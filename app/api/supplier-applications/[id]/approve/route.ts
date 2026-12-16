import { toSupplierRegistration } from '@/lib/server/request-serializers';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { supplierApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { provisionUserFromApplication, ProvisionConflictError } from '@/lib/server/provision-user';
import { latestSiteVisitOutcome } from '@/lib/server/site-visits';
import { checkSiteVisitGate, checkTwoStepAction } from '@/lib/server/two-step-review';
import { afterApplicationApproved, reviewBlockedReason } from '@/lib/server/application-flow';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['nou_officer']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const [row] = await db.select().from(supplierApplications).where(eq(supplierApplications.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { reason?: unknown };
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 2000) : '';
  const decision = checkTwoStepAction('nouApprove', { kind: 'supplier', role: session.role, status: row.status, actorId: session.id, recommenderId: row.hevacrazRecommendedById, reason });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });

  // Defensive: a supplier can only reach the NOU through a recorded site visit.
  const gate = checkSiteVisitGate(await latestSiteVisitOutcome(id));
  if (!gate.ok) return NextResponse.json({ error: gate.message }, { status: gate.httpStatus });

  const blocked = await reviewBlockedReason('supplier_application', id, row.status, 'approve');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  try {
    await provisionUserFromApplication({
      name: row.contactName,
      email: row.email,
      passwordHash: row.passwordHash,
      role: 'vendor',
      region: row.province || row.city,
    });
  } catch (err) {
    if (err instanceof ProvisionConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }

  const [updated] = await db
    .update(supplierApplications)
    .set({
      status: 'approved', reviewedBy: session.name, reviewedAt: new Date(),
      nouDecidedById: session.id, nouDecidedBy: session.name, nouDecidedAt: new Date(), nouDecisionReason: reason,
    })
    .where(and(eq(supplierApplications.id, id), eq(supplierApplications.status, 'pending-nou')))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  // Email the supplier and record the decision — best-effort, never blocks approval
  await afterApplicationApproved(
    { entityType: 'supplier_application', entityId: id, role: 'supplier', name: row.contactName, email: row.email },
    { name: session.name, role: session.role },
    row.status,
    reason,
  );

  return NextResponse.json(toSupplierRegistration(updated));
}
