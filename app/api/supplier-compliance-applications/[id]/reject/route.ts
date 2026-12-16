import { parseReason } from '@/lib/review-modal';
import { recordAuditEventSafe } from '@/lib/server/audit';
import { NextResponse } from 'next/server';
import { and, eq, inArray } from 'drizzle-orm';
import { notifyUserByEmail } from '@/lib/server/notifications';
import { notificationTemplates } from '@/lib/notification-templates';
import { CERTIFICATE_TYPE_LABELS, cleanRejectionReason } from '@/lib/supplier-compliance-review';
import { db } from '@/db/client';
import { supplierComplianceApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import type { SupplierComplianceApplication } from '@/types/index';

function toSupplierComplianceApplication(row: typeof supplierComplianceApplications.$inferSelect): SupplierComplianceApplication {
  return {
    id: row.id,
    supplierEmail: row.supplierEmail,
    supplierName: row.supplierName,
    certificateType: row.certificateType as SupplierComplianceApplication['certificateType'],
    monthCoverage: row.monthCoverage,
    sitesCovered: Number(row.sitesCovered),
    contactPerson: row.contactPerson,
    supportingSummary: row.supportingSummary,
    status: row.status as SupplierComplianceApplication['status'],
    submittedAt: row.submittedAt.toISOString(),
    notes: row.notes ?? undefined,
  };
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const [row] = await db
    .select()
    .from(supplierComplianceApplications)
    .where(eq(supplierComplianceApplications.id, id))
    .limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (row.status !== 'submitted' && row.status !== 'under-review') {
    return NextResponse.json({ error: `This application was already ${row.status}.` }, { status: 409 });
  }

  const body = await req.json().catch(() => ({})) as { notes?: unknown; reason?: unknown };
  const parsedReason = parseReason(body.reason);
  if (parsedReason.error) return NextResponse.json({ error: parsedReason.error }, { status: 400 });
  const reason = cleanRejectionReason(parsedReason.reason ?? body.notes);
  if (!reason) return NextResponse.json({ error: 'A rejection reason is required.' }, { status: 400 });

  const [updated] = await db
    .update(supplierComplianceApplications)
    .set({ status: 'rejected', notes: reason })
    .where(and(eq(supplierComplianceApplications.id, id), inArray(supplierComplianceApplications.status, ['submitted', 'under-review'])))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application was already decided.' }, { status: 409 });

  await recordAuditEventSafe({
    entityType: 'supplier_compliance',
    entityId: updated.id,
    action: 'rejected',
    previousStatus: row.status,
    newStatus: 'rejected',
    performedBy: session.name,
    performedByRole: session.role,
    notes: reason,
  });
  await notifyUserByEmail(updated.supplierEmail, notificationTemplates.supplierComplianceDecision(false, CERTIFICATE_TYPE_LABELS[updated.certificateType], updated.monthCoverage, reason));
  return NextResponse.json(toSupplierComplianceApplication(updated));
}
