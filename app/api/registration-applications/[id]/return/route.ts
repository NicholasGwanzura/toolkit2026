import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { registrationApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { afterApplicationReturned } from '@/lib/server/application-flow';
import { toRegistrationApplication } from '@/lib/server/registration-serializers';
import { applicantKindFor, checkTwoStepAction } from '@/lib/server/two-step-review';

/** NOU step: send a contractor application back to HEVACRAZ with a note. */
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
  const [row] = await db.select().from(registrationApplications).where(eq(registrationApplications.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const decision = checkTwoStepAction('nouReturn', { kind: applicantKindFor('registration_application', row.role), role: session.role, status: row.status, actorId: session.id, recommenderId: row.hevacrazRecommendedById, reason: note });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });

  const [updated] = await db
    .update(registrationApplications)
    .set({ status: 'under-review', nouReturnNote: note, nouReturnedAt: new Date() })
    .where(and(eq(registrationApplications.id, id), eq(registrationApplications.status, 'pending-nou')))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  await afterApplicationReturned(
    { entityType: 'registration_application', entityId: id, role: row.role, name: `${row.firstName} ${row.lastName}`.trim(), email: row.email },
    { name: session.name, role: session.role },
    note,
  );
  return NextResponse.json(toRegistrationApplication(updated));
}
