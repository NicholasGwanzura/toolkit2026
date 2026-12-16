import { NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicianApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { afterApplicationRecommended, reviewBlockedReason } from '@/lib/server/application-flow';
import { PRE_NOU_STATUSES } from '@/lib/server/application-rules';
import { checkTwoStepAction } from '@/lib/server/two-step-review';
import { checkTechnicianDuplicates } from '@/lib/server/technician-duplicates';

/** HEVACRAZ step: recommend a technician to the National Ozone Unit for final approval. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const body = (await req.json().catch(() => ({}))) as { reason?: unknown; linkToExisting?: unknown };
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 2000) : '';

  const { id } = await params;
  const [app] = await db.select().from(technicianApplications).where(eq(technicianApplications.id, id)).limit(1);
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const decision = checkTwoStepAction('recommend', { kind: 'technician', role: session.role, status: app.status, actorId: session.id, reason });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });
  const blocked = await reviewBlockedReason('technician_application', app.id, app.status, 'recommend');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  // Duplicates are settled here, at step 1, so the NOU only sees applications that can be approved.
  const linkToExisting = body.linkToExisting === true;
  const duplicate = await checkTechnicianDuplicates(app, linkToExisting);
  if (duplicate.outcome === 'conflict') return NextResponse.json(duplicate.body, { status: 409 });

  const [updated] = await db
    .update(technicianApplications)
    .set({
      status: 'pending-nou',
      hevacrazRecommendedById: session.id,
      hevacrazRecommendedBy: session.name,
      hevacrazRecommendedAt: new Date(),
      hevacrazReason: reason,
      hevacrazLinkToExisting: duplicate.outcome === 'link',
      nouReturnNote: null,
      nouReturnedAt: null,
    })
    .where(and(eq(technicianApplications.id, id), inArray(technicianApplications.status, PRE_NOU_STATUSES as ('submitted' | 'under-review')[])))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  await afterApplicationRecommended(
    { entityType: 'technician_application', entityId: id, role: 'technician', name: app.name, email: app.email },
    { name: session.name, role: session.role },
    app.status,
    reason,
  );
  return NextResponse.json({ id, status: updated.status, hevacrazRecommendedBy: session.name, hevacrazRecommendedAt: updated.hevacrazRecommendedAt?.toISOString() });
}
