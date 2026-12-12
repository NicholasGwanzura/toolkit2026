import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { supplierLedger } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { requireApprovedSupplier } from '@/lib/server/supplier-access';
import { recordAuditEventSafe } from '@/lib/server/audit';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Marks one ledger line as filed with the NOU. Nothing else about an entry can be changed. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin', 'vendor']);
    if (session.role === 'vendor') session = await requireApprovedSupplier(req);
  } catch (e) {
    return e as Response;
  }

  const body = await req.json().catch(() => null) as { reportedToNou?: unknown } | null;
  if (body?.reportedToNou !== true) {
    return NextResponse.json({ error: 'Only marking an entry as filed with the NOU is supported.' }, { status: 400 });
  }

  const { id } = await params;
  const [row] = UUID.test(id)
    ? await db.select().from(supplierLedger).where(eq(supplierLedger.id, id)).limit(1)
    : [];
  // Another supplier's entry is reported as missing, so ids cannot be probed.
  if (!row || (session.role === 'vendor' && row.supplierEmail !== session.email)) {
    return NextResponse.json({ error: 'Ledger entry not found.' }, { status: 404 });
  }

  if (!row.reportedToNou) {
    await db.update(supplierLedger).set({ reportedToNou: true }).where(eq(supplierLedger.id, id));
    await recordAuditEventSafe({
      entityType: 'supplier_ledger',
      entityId: id,
      action: 'marked_filed_with_nou',
      previousStatus: 'pending',
      newStatus: 'filed',
      performedBy: session.name,
      performedByRole: session.role,
      notes: `Invoice ${row.invoiceNumber}`,
    });
  }
  return NextResponse.json({ id, reportedToNou: true });
}
