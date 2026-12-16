import { NextResponse } from 'next/server';
import { MAX_LIST_ROWS } from '@/lib/server/list-limits';
import { and, asc, inArray, ne, or, eq, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { trainingSessions } from '@/db/schema/index';
import { readSessionFromRequest, requireRole } from '@/lib/server/auth';
import { toTrainingSession } from '@/lib/server/request-serializers';
import { validateTrainingSession } from '@/lib/training-session';
import { APPROVED_STATUSES, initialStatusFor } from '@/lib/training-approval';
import { recordAuditEventSafe } from '@/lib/server/audit';
import { notifyRole } from '@/lib/server/notifications';
import type { TrainingSession } from '@/types/index';

// Public GET — the marketing training schedule reads this without auth.
// Old seeds inserted training sessions under the demo trainer account; hide them from every
// calendar. scripts/remove-demo-training.ts deletes the rows when a DATABASE_URL is available.
export async function GET(req: Request) {
  // Contact details (trainerEmail) are only for signed-in trainers, lecturers and admins.
  const caller = await readSessionFromRequest(req).catch(() => null);
  const isStaff = !!caller && ['trainer', 'lecturer', 'org_admin'].includes(caller.role);
  // Approved sessions are public. Trainers also see their own pending and rejected plans;
  // org_admin sees everything. Visibility is decided here in the query, never by the client.
  const notDemo = or(
    ne(trainingSessions.trainerName, 'Demo Trainer'),
    ne(trainingSessions.trainerEmail, 'trainer@coolpro.demo'),
  );
  const approved = inArray(trainingSessions.status, [...APPROVED_STATUSES]);
  let visibility: SQL | undefined = approved;
  if (caller?.role === 'org_admin') visibility = undefined;
  else if (caller && (caller.role === 'trainer' || caller.role === 'lecturer')) {
    visibility = or(approved, eq(trainingSessions.createdBy, caller.id), eq(trainingSessions.trainerEmail, caller.email));
  }
  const rows = await db
    .select()
    .from(trainingSessions)
    .where(visibility ? and(notDemo, visibility) : notDemo)
    .orderBy(asc(trainingSessions.startDate))
    .limit(MAX_LIST_ROWS);
  return NextResponse.json(
    rows.map((row) => {
      const { trainerEmail, submittedAt, reviewedBy, reviewedAt, reviewNote, editedAfterApproval, ...publicFields } = toTrainingSession(row);
      if (!isStaff) return publicFields;
      return { ...publicFields, trainerEmail, submittedAt, reviewedBy, reviewedAt, reviewNote, editedAfterApproval };
    }),
  );
}

export async function POST(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['trainer', 'lecturer', 'org_admin']);
  } catch (e) {
    return e as Response;
  }

  const body = await req.json().catch(() => ({})) as Partial<TrainingSession>;
  const result = validateTrainingSession({
    title: typeof body.title === 'string' ? body.title : '',
    summary: typeof body.summary === 'string' ? body.summary : '',
    venue: typeof body.venue === 'string' ? body.venue : '',
    province: typeof body.province === 'string' ? body.province : '',
    startDate: new Date(body.startDate ?? ''),
    endDate: new Date(body.endDate ?? ''),
    seats: Number(body.seats),
    trainingType: body.trainingType,
    host: session.role === 'org_admin' ? (body.host ?? undefined) : undefined,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  const values = result.value;
  const status = initialStatusFor(session.role);
  const [inserted] = await db
    .insert(trainingSessions)
    .values({
      title: values.title,
      summary: values.summary,
      venue: values.venue,
      province: values.province,
      startDate: values.startDate,
      endDate: values.endDate,
      feeUsd: '0', // training is free; column is NOT NULL and kept for history
      seats: values.seats,
      seatsRemaining: values.seats,
      trainingType: values.trainingType,
      host: values.host ?? 'hevacraz',
      trainerName: session.name,
      trainerEmail: session.email,
      status,
      createdBy: session.id,
      submittedAt: status === 'pending_approval' ? new Date() : null,
    })
    .returning();

  await recordAuditEventSafe({
    entityType: 'training_session',
    entityId: inserted.id,
    action: status === 'pending_approval' ? 'submitted' : 'created',
    newStatus: status,
    performedBy: session.name,
    performedByRole: session.role,
  });
  if (status === 'pending_approval') {
    await notifyRole('org_admin', {
      kind: 'training_submitted',
      title: 'Training awaiting approval',
      body: `${session.name} submitted "${inserted.title}" for approval.`,
      link: '/admin/trainings',
    });
  }

  return NextResponse.json(toTrainingSession(inserted), { status: 201 });
}
