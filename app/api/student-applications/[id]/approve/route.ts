import { NextResponse } from 'next/server';
import { and, count, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { applicationDocuments, studentApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { provisionUserFromApplication, ProvisionConflictError } from '@/lib/server/provision-user';
import { afterApplicationApproved, reviewBlockedReason } from '@/lib/server/application-flow';
import { studentIdBlockReason } from '@/lib/student-id';
import { studentRegion } from '@/lib/student-region';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const [row] = await db
    .select()
    .from(studentApplications)
    .where(eq(studentApplications.id, id))
    .limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const [{ total: documentCount }] = await db
    .select({ total: count() })
    .from(applicationDocuments)
    .where(and(eq(applicationDocuments.entityType, 'student_application'), eq(applicationDocuments.entityId, id)));
  const missingId = studentIdBlockReason({ idDocumentName: row.idDocumentName, documentCount: Number(documentCount), passwordHash: row.passwordHash });
  if (missingId) return NextResponse.json({ error: missingId }, { status: 409 });

  const blocked = await reviewBlockedReason('student_application', id, row.status, 'approve');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  try {
    await provisionUserFromApplication({
      name: `${row.firstName} ${row.lastName}`.trim(),
      email: row.email,
      passwordHash: row.passwordHash,
      role: 'student',
      region: studentRegion(row.surveyData),
    });
  } catch (err) {
    if (err instanceof ProvisionConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }

  const [updated] = await db
    .update(studentApplications)
    .set({ status: 'approved', reviewedBy: session.name, reviewedAt: new Date() })
    .where(eq(studentApplications.id, id))
    .returning();

  // Email the applicant and record the decision — best-effort, never blocks approval
  await afterApplicationApproved(
    { entityType: 'student_application', entityId: id, role: 'student', name: `${row.firstName} ${row.lastName}`.trim(), email: row.email },
    { name: session.name, role: session.role },
    row.status,
  );

  return NextResponse.json({
    id: updated.id,
    status: updated.status,
    reviewedAt: updated.reviewedAt?.toISOString(),
    reviewedBy: updated.reviewedBy,
  });
}
