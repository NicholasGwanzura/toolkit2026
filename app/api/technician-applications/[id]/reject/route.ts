import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicianApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { checkTwoStepAction } from '@/lib/server/two-step-review';
import { afterApplicationRejected, reviewBlockedReason } from '@/lib/server/application-flow';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin', 'nou_officer']);
  } catch (e) {
    return e as Response;
  }

  // The reviewer's required `reason` (or `applicantMessage` / `notes`) is the ONLY text that can
  // appear in the rejection email. `internalNotes` is admin-only and never emailed.
  const body = (await req.json().catch(() => ({}))) as {
    notes?: string;
    reason?: string;
    internalNotes?: string;
    applicantMessage?: string;
  };

  const { id } = await params;
  const [row] = await db
    .select()
    .from(technicianApplications)
    .where(eq(technicianApplications.id, id))
    .limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const reason = (body.reason ?? body.applicantMessage ?? body.notes ?? '').toString().trim().slice(0, 2000);
  const decision = checkTwoStepAction(session.role === 'nou_officer' ? 'nouReject' : 'hevacrazReject', {
    kind: 'technician', role: session.role, status: row.status, actorId: session.id, recommenderId: row.hevacrazRecommendedById, reason,
  });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });
  const blocked = await reviewBlockedReason('technician_application', row.id, row.status, 'reject');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  const internalReviewNote = [reason, body.internalNotes]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' — ') || null;

  const [updated] = await db
    .update(technicianApplications)
    .set({
      status: 'rejected',
      reviewedBy: session.name,
      reviewedAt: new Date(),
      reviewNote: internalReviewNote,
      ...(session.role === 'nou_officer'
        ? { nouDecidedById: session.id, nouDecidedBy: session.name, nouDecidedAt: new Date(), nouDecisionReason: reason }
        : {}),
    })
    .where(and(eq(technicianApplications.id, id), eq(technicianApplications.status, row.status)))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  await afterApplicationRejected(
    { entityType: 'technician_application', entityId: row.id, role: 'technician', name: row.name, email: row.email },
    { name: session.name, role: session.role },
    row.status,
    // The note an admin types in the reject box is the message the applicant sees.
    { applicantMessage: reason, internalNote: internalReviewNote ?? undefined },
  );

  return NextResponse.json({
    id: updated.id,
    status: updated.status,
    reviewedAt: updated.reviewedAt?.toISOString(),
    reviewedBy: updated.reviewedBy,
    reviewNote: updated.reviewNote,
  });
}
