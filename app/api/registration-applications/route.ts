import { ACCOUNT_EXISTS_MESSAGE, accountExistsFor } from '@/lib/server/applicant-lookup';
import { parseApplicationListQuery } from '@/lib/application-list-query';
import { pagedBody } from '@/lib/paging';
import { applicationListWhere, lastConfirmationEmails } from '@/lib/server/application-list';
import { MAX_LIST_ROWS, capRows } from '@/lib/server/list-limits';
import { NextResponse } from 'next/server';
import { and, count, desc, eq, or } from 'drizzle-orm';
import { db } from '@/db/client';
import { registrationApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { hashPassword } from '@/lib/server/password';
import { checkRateLimit, getClientIp } from '@/lib/server/rate-limit';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';
import { startApplicantVerification } from '@/lib/server/application-flow';
import { pendingVerificationIds } from '@/lib/server/email-verification';
import { validateRegistrationApplication } from '@/lib/server/registration-validation';
import { toRegistrationApplication } from '@/lib/server/registration-serializers';

const SIGNUP_RATE_LIMIT = 5;
const SIGNUP_RATE_WINDOW_MS = 15 * 60 * 1000;

export async function GET(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['org_admin', 'nou_officer']);
  } catch (e) {
    return e as Response;
  }

  const parsed = parseApplicationListQuery(new URL(req.url).searchParams);
  // The National Ozone Unit only sees contractors that HEVACRAZ has recommended to it.
  const isNou = session.role === 'nou_officer';
  const query = isNou ? { ...parsed, statuses: ['pending-nou' as const], emailState: undefined } : parsed;
  const baseWhere = applicationListWhere(query, registrationApplications.status, [
    registrationApplications.firstName, registrationApplications.lastName, registrationApplications.email,
  ], { entityType: 'registration_application', idColumn: registrationApplications.id });
  const where = isNou ? and(baseWhere, eq(registrationApplications.role, 'contractor')) : baseWhere;
  const toBody = async (rows: Array<typeof registrationApplications.$inferSelect>) => {
    const unconfirmed = await pendingVerificationIds('registration_application', rows.map((row) => row.id));
    const lastEmail = await lastConfirmationEmails('registration_application', [...unconfirmed]);
    return rows.map((row) => ({ ...toRegistrationApplication(row, unconfirmed.has(row.id)), lastEmail: lastEmail.get(row.id) }));
  };

  if (query.paging) {
    const [rows, [{ total }]] = await Promise.all([
      db.select().from(registrationApplications).where(where).orderBy(desc(registrationApplications.submittedAt))
        .limit(query.paging.pageSize).offset(query.paging.offset),
      db.select({ total: count() }).from(registrationApplications).where(where),
    ]);
    return NextResponse.json(pagedBody(await toBody(rows), Number(total), query.paging));
  }

  const { rows, headers } = capRows(await db.select().from(registrationApplications).where(where)
    .orderBy(desc(registrationApplications.submittedAt)).limit(MAX_LIST_ROWS + 1));
  return NextResponse.json(await toBody(rows), { headers });
}

/** Public: a trainer, lecturer or contractor applies. Nothing is created until an admin approves. */
export async function POST(req: Request) {
  if (!await checkRateLimit(`registration-application:${getClientIp(req)}`, SIGNUP_RATE_LIMIT, SIGNUP_RATE_WINDOW_MS)) {
    return NextResponse.json({ error: 'Too many applications from this address. Try again later.' }, { status: 429 });
  }

  const parsed = validateRegistrationApplication(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const input = parsed.value;

  if (!SELF_SIGNUP_OPEN[input.role]) {
    return NextResponse.json({ error: 'Registration for this role is currently closed.' }, { status: 403 });
  }

  if (await accountExistsFor(input.email)) {
    return NextResponse.json({ error: ACCOUNT_EXISTS_MESSAGE }, { status: 409 });
  }

  const [duplicate] = await db
    .select({ id: registrationApplications.id })
    .from(registrationApplications)
    .where(and(
      eq(registrationApplications.email, input.email),
      or(eq(registrationApplications.status, 'submitted'), eq(registrationApplications.status, 'under-review'), eq(registrationApplications.status, 'pending-nou')),
    ))
    .limit(1);
  if (duplicate) {
    return NextResponse.json({ error: 'An application with this email is already under review.' }, { status: 409 });
  }

  const [inserted] = await db
    .insert(registrationApplications)
    .values({
      role: input.role,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      phone: input.phone,
      region: input.region,
      organisation: input.organisation,
      experienceSummary: input.experienceSummary,
      details: input.details,
      idDocumentName: input.idDocumentName,
      status: 'submitted',
    })
    .returning();

  await startApplicantVerification({
    entityType: 'registration_application',
    entityId: inserted.id,
    role: inserted.role,
    name: `${inserted.firstName} ${inserted.lastName}`.trim(),
    email: inserted.email,
  });

  return NextResponse.json({ id: inserted.id, status: inserted.status, role: inserted.role }, { status: 201 });
}
