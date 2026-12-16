import { toSupplierRegistration } from '@/lib/server/request-serializers';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { supplierApplications } from '@/db/schema/index';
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

  const { id } = await params;
  const [row] = await db.select().from(supplierApplications).where(eq(supplierApplications.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // `reason` (or `applicantMessage`/`notes`) is required and is what the applicant is emailed.
  const body = await req.json().catch(() => ({})) as { reason?: string; notes?: string; applicantMessage?: string; internalNotes?: string };
  const applicantMessage = (body.reason ?? body.applicantMessage ?? body.notes ?? '').toString().trim().slice(0, 2000);
  const internalNote = body.internalNotes?.trim().slice(0, 1000) || undefined;
  const decision = checkTwoStepAction(session.role === 'nou_officer' ? 'nouReject' : 'hevacrazReject', {
    kind: 'supplier', role: session.role, status: row.status, actorId: session.id, recommenderId: row.hevacrazRecommendedById, reason: applicantMessage,
  });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });
  const blocked = await reviewBlockedReason('supplier_application', id, row.status, 'reject');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  const [updated] = await db
    .update(supplierApplications)
    .set({
      status: 'rejected',
      reviewedBy: session.name,
      reviewedAt: new Date(),
      reviewNote: [applicantMessage, internalNote].filter(Boolean).join(' | ') || null,
      ...(session.role === 'nou_officer'
        ? { nouDecidedById: session.id, nouDecidedBy: session.name, nouDecidedAt: new Date(), nouDecisionReason: applicantMessage }
        : {}),
    })
    .where(and(eq(supplierApplications.id, id), eq(supplierApplications.status, row.status)))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  await afterApplicationRejected(
    { entityType: 'supplier_application', entityId: id, role: 'supplier', name: row.contactName, email: row.email },
    { name: session.name, role: session.role },
    row.status,
    { applicantMessage, internalNote: [applicantMessage, internalNote].filter(Boolean).join(' | ') },
  );

  return NextResponse.json(toSupplierRegistration(updated));
}
