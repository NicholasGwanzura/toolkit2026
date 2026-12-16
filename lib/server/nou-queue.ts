import { count, eq, and } from 'drizzle-orm';
import { db } from '@/db/client';
import { registrationApplications, supplierApplications, technicianApplications } from '@/db/schema/index';

export interface NouQueueCounts {
  technicians: number;
  contractors: number;
  suppliers: number;
  total: number;
}

/** Applications HEVACRAZ has recommended and the National Ozone Unit has yet to decide. */
export async function loadNouQueueCounts(): Promise<NouQueueCounts> {
  const [[t], [c], [s]] = await Promise.all([
    db.select({ n: count() }).from(technicianApplications).where(eq(technicianApplications.status, 'pending-nou')),
    db.select({ n: count() }).from(registrationApplications).where(and(eq(registrationApplications.status, 'pending-nou'), eq(registrationApplications.role, 'contractor'))),
    db.select({ n: count() }).from(supplierApplications).where(eq(supplierApplications.status, 'pending-nou')),
  ]);
  const technicians = Number(t?.n ?? 0);
  const contractors = Number(c?.n ?? 0);
  const suppliers = Number(s?.n ?? 0);
  return { technicians, contractors, suppliers, total: technicians + contractors + suppliers };
}
