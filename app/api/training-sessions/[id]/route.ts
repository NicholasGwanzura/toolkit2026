import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { trainingSessions } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { toTrainingSession } from '@/lib/server/request-serializers';
import { validateTrainingSession } from '@/lib/training-session';
import { canModifySession, changedReapprovalFields, statusAfterEdit } from '@/lib/training-approval';
import { recordAuditEventSafe } from '@/lib/server/audit';
import { notifyRole } from '@/lib/server/notifications';
import type { TrainingSession } from '@/types/index';

type EditableFields = Partial<
  Pick<TrainingSession, 'title' | 'summary' | 'venue' | 'province' | 'startDate' | 'endDate' | 'seats' | 'trainingType' | 'host'>
>;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['trainer', 'lecturer', 'org_admin']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const [row] = await db.select().from(trainingSessions).where(eq(trainingSessions.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!canModifySession(row, session)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({})) as EditableFields;
  const result = validateTrainingSession({
    title: body.title ?? row.title,
    summary: body.summary ?? row.summary,
    venue: body.venue ?? row.venue,
    province: body.province ?? row.province,
    startDate: body.startDate !== undefined ? new Date(body.startDate) : row.startDate,
    endDate: body.endDate !== undefined ? new Date(body.endDate) : row.endDate,
    seats: body.seats !== undefined ? Number(body.seats) : row.seats,
    trainingType: body.trainingType ?? row.trainingType,
    // Only HEVACRAZ admins can change the host; anyone else's value is ignored.
    host: session.role === 'org_admin' ? (body.host ?? row.host) : row.host,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  const values = result.value;
  const booked = Math.max(0, row.seats - row.seatsRemaining);
  if (values.seats < booked) {
    return NextResponse.json({ error: `Seats cannot be fewer than the ${booked} already booked.` }, { status: 409 });
  }

  const changed = changedReapprovalFields(
    { title: row.title, startDate: row.startDate, endDate: row.endDate, venue: row.venue, seats: row.seats },
    { title: values.title, startDate: values.startDate, endDate: values.endDate, venue: values.venue, seats: values.seats },
  );
  const outcome = statusAfterEdit(row.status, session.role, changed.length > 0);
  const resubmitted = session.role !== 'org_admin' && outcome.status === 'pending_approval' && row.status !== 'pending_approval';

  const [updated] = await db
    .update(trainingSessions)
    .set({
      status: outcome.status,
      ...(resubmitted
        ? { submittedAt: new Date(), editedAfterApproval: outcome.sentBackForApproval, ...(row.status === 'rejected' ? {} : { reviewNote: null }) }
        : {}),
      title: values.title,
      summary: values.summary,
      venue: values.venue,
      province: values.province,
      startDate: values.startDate,
      endDate: values.endDate,
      seats: values.seats,
      trainingType: values.trainingType,
      host: values.host ?? row.host,
      seatsRemaining: values.seats - booked,
    })
    .where(eq(trainingSessions.id, id))
    .returning();

  if (resubmitted) {
    await recordAuditEventSafe({
      entityType: 'training_session',
      entityId: id,
      action: outcome.sentBackForApproval ? 'resubmitted_after_edit' : 'resubmitted',
      previousStatus: row.status,
      newStatus: outcome.status,
      performedBy: session.name,
      performedByRole: session.role,
      notes: changed.length ? `Changed: ${changed.join(', ')}` : undefined,
    });
    await notifyRole('org_admin', {
      kind: 'training_submitted',
      title: 'Training awaiting approval',
      body: `${session.name} ${outcome.sentBackForApproval ? 'edited an approved training and resubmitted' : 'resubmitted'} "${updated.title}".`,
      link: '/admin/trainings',
    });
  }
  return NextResponse.json(toTrainingSession(updated));
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['trainer', 'lecturer', 'org_admin']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const [row] = await db.select().from(trainingSessions).where(eq(trainingSessions.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!canModifySession(row, session)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await db.delete(trainingSessions).where(eq(trainingSessions.id, id));
  return NextResponse.json({ deleted: true, id });
}
