import { desc, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { supplierSiteVisits } from '@/db/schema/index';
import type { SiteVisitOutcome } from '@/lib/server/two-step-review';

/** Latest visit first. */
export async function listSiteVisits(applicationId: string) {
  return db.select().from(supplierSiteVisits)
    .where(eq(supplierSiteVisits.supplierApplicationId, applicationId))
    .orderBy(desc(supplierSiteVisits.visitDate), desc(supplierSiteVisits.createdAt));
}

/** Outcome of the most recent visit, or null when none exists. */
export async function latestSiteVisitOutcome(applicationId: string): Promise<SiteVisitOutcome | null> {
  const [latest] = (await listSiteVisits(applicationId)).slice(0, 1);
  return latest ? (latest.outcome as SiteVisitOutcome) : null;
}
