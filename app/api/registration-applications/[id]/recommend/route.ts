import { NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { registrationApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { afterApplicationRecommended, reviewBlockedReason } from '@/lib/server/application-flow';
import { PRE_NOU_STATUSES } from '@/lib/server/application-rules';
import { toRegistrationApplication } from '@/lib/server/registration-serializers';
import { applicantKindFor, checkTwoStepAction } from '@/lib/server/two-step-review';

/** HEVACRAZ step: recommend a contractor to the National Ozone Unit for final approval. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const body = (await req.json().catch(() => ({}))) as { reason?: unknown };
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 2000) : '';

  const { id } = await params;
  const [row] = await db.select().from(registrationApplications).where(eq(registrationApplications.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const decision = checkTwoStepAction('recommend', { kind: applicantKindFor('registration_application', row.role), role: session.role, status: row.status, actorId: session.id, reason });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });
  const blocked = await reviewBlockedReason('registration_application', id, row.status, 'recommend');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  const [updated] = await db
    .update(registrationApplications)
    .set({
      status: 'pending-nou',
      hevacrazRecommendedById: session.id,
      hevacrazRecommendedBy: session.name,
      hevacrazRecommendedAt: new Date(),
      hevacrazReason: reason,
      nouReturnNote: null,
      nouReturnedAt: null,
    })
    .where(and(eq(registrationApplications.id, id), inArray(registrationApplications.status, PRE_NOU_STATUSES as ('submitted' | 'under-review')[])))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  await afterApplicationRecommended(
    { entityType: 'registration_application', entityId: id, role: row.role, name: `${row.firstName} ${row.lastName}`.trim(), email: row.email },
    { name: session.name, role: session.role },
    row.status,
    reason,
  );
  return NextResponse.json(toRegistrationApplication(updated));
}
