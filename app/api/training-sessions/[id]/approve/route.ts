import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { trainingSessions } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { parseReason } from '@/lib/review-modal';
import { recordAuditEventSafe } from '@/lib/server/audit';
import { notifyUser, notifyUserByEmail } from '@/lib/server/notifications';
import { notificationTemplates } from '@/lib/notification-templates';
import { toTrainingSession } from '@/lib/server/request-serializers';
import { canReview } from '@/lib/training-approval';

// HEVACRAZ (org_admin) decision on a trainer-planned session. A reason is required and audited.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const parsed = parseReason((await req.json().catch(() => ({})) as { reason?: unknown }).reason);
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (!parsed.reason) return NextResponse.json({ error: 'A reason is required.' }, { status: 400 });

  const [row] = await db.select().from(trainingSessions).where(eq(trainingSessions.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!canReview(row.status)) {
    return NextResponse.json({ error: 'Only trainings awaiting approval can be reviewed.' }, { status: 409 });
  }

  const [updated] = await db
    .update(trainingSessions)
    .set({ status: 'scheduled', reviewedBy: session.name, reviewedAt: new Date(), reviewNote: parsed.reason, editedAfterApproval: false })
    .where(and(eq(trainingSessions.id, id), eq(trainingSessions.status, 'pending_approval')))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This training was already reviewed.' }, { status: 409 });

  await recordAuditEventSafe({
    entityType: 'training_session',
    entityId: id,
    action: 'approved',
    previousStatus: row.status,
    newStatus: 'scheduled',
    performedBy: session.name,
    performedByRole: session.role,
    notes: parsed.reason,
  });
  const content = notificationTemplates.trainingDecision('approved', updated.title, parsed.reason);
  if (row.createdBy) await notifyUser(row.createdBy, content);
  else await notifyUserByEmail(row.trainerEmail, content);
  return NextResponse.json(toTrainingSession(updated));
}
