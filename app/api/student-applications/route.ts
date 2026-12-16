import { ACCOUNT_EXISTS_MESSAGE, accountExistsFor } from '@/lib/server/applicant-lookup';
import { parseApplicationListQuery } from '@/lib/application-list-query';
import { pagedBody } from '@/lib/paging';
import { applicationListWhere, lastConfirmationEmails } from '@/lib/server/application-list';
import { MAX_LIST_ROWS, capRows } from '@/lib/server/list-limits';
import { NextResponse } from 'next/server';
import { and, count, desc, eq, or } from 'drizzle-orm';
import { db } from '@/db/client';
import { studentApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { hashPassword, isPasswordStrongEnough, MIN_PASSWORD_LENGTH } from '@/lib/server/password';
import { checkRateLimit, getClientIp } from '@/lib/server/rate-limit';
import { startApplicantVerification } from '@/lib/server/application-flow';
import { pendingVerificationIds } from '@/lib/server/email-verification';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';
import { readStudentSubmission, storeStudentIdFile } from '@/lib/server/student-submission';
import { safeDocumentName } from '@/lib/application-documents';
import type { StudentApplication } from '@/types/index';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';

const SIGNUP_RATE_LIMIT = 5;
const SIGNUP_RATE_WINDOW_MS = 15 * 60 * 1000;

function toStudentApplication(row: typeof studentApplications.$inferSelect): StudentApplication {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    polytech: row.polytech,
    fieldOfStudy: row.fieldOfStudy,
    studentIdNumber: row.studentIdNumber,
    enrolmentYear: row.enrolmentYear,
    idDocumentName: row.idDocumentName ?? undefined,
    status: row.status as StudentApplication['status'],
    reviewedAt: row.reviewedAt?.toISOString() ?? undefined,
    reviewedBy: row.reviewedBy ?? undefined,
    reviewNote: row.reviewNote ?? undefined,
    submittedAt: row.submittedAt.toISOString(),
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }
  void session;

  const query = parseApplicationListQuery(new URL(req.url).searchParams);
  const where = applicationListWhere(query, studentApplications.status, [
    studentApplications.firstName, studentApplications.lastName, studentApplications.email,
    studentApplications.polytech, studentApplications.fieldOfStudy, studentApplications.studentIdNumber,
  ], { entityType: 'student_application', idColumn: studentApplications.id });
  const toBody = async (rows: Array<typeof studentApplications.$inferSelect>) => {
    const unconfirmed = await pendingVerificationIds('student_application', rows.map((row) => row.id));
    const lastEmail = await lastConfirmationEmails('student_application', [...unconfirmed]);
    return rows.map((row) => ({ ...toStudentApplication(row), emailUnconfirmed: unconfirmed.has(row.id), lastEmail: lastEmail.get(row.id) }));
  };

  if (query.paging) {
    const [rows, [{ total }]] = await Promise.all([
      db.select().from(studentApplications).where(where).orderBy(desc(studentApplications.submittedAt))
        .limit(query.paging.pageSize).offset(query.paging.offset),
      db.select({ total: count() }).from(studentApplications).where(where),
    ]);
    return NextResponse.json(pagedBody(await toBody(rows), Number(total), query.paging));
  }

  const { rows, headers } = capRows(await db.select().from(studentApplications).where(where)
    .orderBy(desc(studentApplications.submittedAt)).limit(MAX_LIST_ROWS + 1));
  return NextResponse.json(await toBody(rows), { headers });
}

export async function POST(req: Request) {
  if (!SELF_SIGNUP_OPEN.student) {
    return NextResponse.json({ error: 'Student self-registration is currently closed.' }, { status: 403 });
  }
  if (!await checkRateLimit(`student-application:${getClientIp(req)}`, SIGNUP_RATE_LIMIT, SIGNUP_RATE_WINDOW_MS)) {
    return NextResponse.json({ error: 'Too many applications from this address. Try again later.' }, { status: 429 });
  }

  // Sent as a form: the details as JSON plus the student ID file. No file, no application.
  const submission = await readStudentSubmission<Partial<StudentApplication> & { password?: string; province?: string }>(req, { requireFile: true });
  if (!submission.ok) return submission.response;
  const { body, file: idFile } = submission;

  const required: Array<keyof StudentApplication> = [
    'firstName', 'lastName', 'email', 'phone', 'polytech',
    'fieldOfStudy', 'studentIdNumber', 'enrolmentYear',
  ];
  for (const key of required) {
    if (!body[key]) {
      return NextResponse.json({ error: `${key} is required` }, { status: 400 });
    }
  }

  const province = ZIMBABWE_PROVINCES.find((p) => p.name === body.province)?.name;
  if (!province) return NextResponse.json({ error: 'province is required' }, { status: 400 });

  if (!isPasswordStrongEnough(body.password ?? '')) {
    return NextResponse.json(
      { error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` },
      { status: 400 },
    );
  }

  const email = String(body.email).trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
  }

  if (await accountExistsFor(email)) {
    return NextResponse.json({ error: ACCOUNT_EXISTS_MESSAGE }, { status: 409 });
  }

  const [duplicate] = await db
    .select({ id: studentApplications.id })
    .from(studentApplications)
    .where(
      and(
        eq(studentApplications.email, email),
        or(
          eq(studentApplications.status, 'submitted'),
          eq(studentApplications.status, 'under-review'),
        ),
      ),
    )
    .limit(1);

  if (duplicate) {
    return NextResponse.json(
      { error: 'An application with this email is already under review.' },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(body.password!);

  const [inserted] = await db
    .insert(studentApplications)
    .values({
      firstName: String(body.firstName).trim(),
      lastName: String(body.lastName).trim(),
      email,
      passwordHash,
      phone: String(body.phone).trim(),
      polytech: String(body.polytech).trim(),
      fieldOfStudy: String(body.fieldOfStudy).trim(),
      studentIdNumber: String(body.studentIdNumber).trim(),
      enrolmentYear: Number(body.enrolmentYear),
      idDocumentName: safeDocumentName(idFile!.name),
      surveyData: { province },
      status: 'submitted',
    })
    .returning();

  await storeStudentIdFile(inserted.id, idFile!);

  // Ask the applicant to confirm their email. Admins are told once it is confirmed.
  await startApplicantVerification({
    entityType: 'student_application',
    entityId: inserted.id,
    role: 'student',
    name: `${inserted.firstName} ${inserted.lastName}`.trim(),
    email: inserted.email,
  });

  return NextResponse.json(toStudentApplication(inserted), { status: 201 });
}
