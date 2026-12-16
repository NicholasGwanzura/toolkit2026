import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicianApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { afterApplicationReturned } from '@/lib/server/application-flow';
import { checkTwoStepAction } from '@/lib/server/two-step-review';

/** NOU step: send a technician application back to HEVACRAZ with a note. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['nou_officer']);
  } catch (e) {
    return e as Response;
  }

  const body = (await req.json().catch(() => ({}))) as { reason?: unknown; note?: unknown };
  const raw = body.reason ?? body.note;
  const note = typeof raw === 'string' ? raw.trim().slice(0, 2000) : '';

  const { id } = await params;
  const [app] = await db.select().from(technicianApplications).where(eq(technicianApplications.id, id)).limit(1);
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const decision = checkTwoStepAction('nouReturn', { kind: 'technician', role: session.role, status: app.status, actorId: session.id, recommenderId: app.hevacrazRecommendedById, reason: note });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });

  const [updated] = await db
    .update(technicianApplications)
    .set({ status: 'under-review', nouReturnNote: note, nouReturnedAt: new Date() })
    .where(and(eq(technicianApplications.id, id), eq(technicianApplications.status, 'pending-nou')))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  await afterApplicationReturned(
    { entityType: 'technician_application', entityId: id, role: 'technician', name: app.name, email: app.email },
    { name: session.name, role: session.role },
    note,
  );
  return NextResponse.json({ id, status: updated.status, nouReturnNote: note });
}
