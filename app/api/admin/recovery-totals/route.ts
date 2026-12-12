import { NextResponse } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { gasUsageLogs, supplierReorders } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { loadGwpLookup } from '@/lib/server/gwp-catalogue';
import { emissionsAvoidedTonnes, totalKg, unknownGwpGases, withCatalogueGwp, type RecoveryRow } from '@/lib/recovery-emissions';

/**
 * Recovered refrigerant, all time: what technicians logged in the field, plus the emissions avoided
 * by that and by approved supplier recovery returns.
 */
export async function GET(req: Request) {
  try {
    await requireRole(req, ['org_admin', 'nou_officer']);
  } catch (e) {
    return e as Response;
  }

  const rows = await db
    .select({
      refrigerant: gasUsageLogs.refrigerantType,
      kg: sql<string>`coalesce(sum(${gasUsageLogs.amount}), 0)`,
      gwp: sql<string | null>`max(${gasUsageLogs.gwp})`,
    })
    .from(gasUsageLogs)
    .where(eq(gasUsageLogs.actionType, 'Recovery'))
    .groupBy(gasUsageLogs.refrigerantType);

  const returns = await db
    .select({ refrigerant: supplierReorders.gasType, kg: sql<string>`coalesce(sum(${supplierReorders.quantityKg}), 0)` })
    .from(supplierReorders)
    .where(and(eq(supplierReorders.status, 'approved'), eq(supplierReorders.reorderType, 'recovery')))
    .groupBy(supplierReorders.gasType);

  const lookup = await loadGwpLookup();
  const recovery: RecoveryRow[] = withCatalogueGwp(rows.map((row) => ({
    refrigerant: row.refrigerant,
    kg: Number(row.kg),
    gwp: row.gwp === null ? null : Number(row.gwp),
  })), lookup);
  const all: RecoveryRow[] = [...recovery, ...returns.map((row) => ({ refrigerant: row.refrigerant, kg: Number(row.kg), gwp: lookup(row.refrigerant) ?? null }))];

  return NextResponse.json({
    fieldRecoveredKg: totalKg(recovery),
    emissionsAvoidedTonnes: emissionsAvoidedTonnes(all, lookup),
    unknownGwp: unknownGwpGases(all, lookup),
  });
}
