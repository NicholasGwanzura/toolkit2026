import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { requireRole } from '@/lib/server/auth';
import { loadGwpLookup } from '@/lib/server/gwp-catalogue';
import { monthlyRecovery, recoverySummary, tco2eByGas } from '@/lib/recovery-analytics';
import { withCatalogueGwp } from '@/lib/recovery-emissions';
import {
  getMostUsedRefrigerants,
  getMostInstalledRefrigerants,
  getMostRecoveredRefrigerants,
  getClassificationBreakdown,
  getMonthlyUsageTrend,
  getUnlinkedRefrigerants,
} from '@/lib/whatgas/analytics';

export async function GET(req: Request) {
  try {
    await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  try {
  const [mostUsed, mostInstalled, mostRecovered, classificationBreakdown, monthlyTrend, unlinked] =
    await Promise.all([
      getMostUsedRefrigerants(10),
      getMostInstalledRefrigerants(10),
      getMostRecoveredRefrigerants(10),
      getClassificationBreakdown(),
      getMonthlyUsageTrend(),
      getUnlinkedRefrigerants(),
    ]);

  // Every recovery log, all time, with its month: the base for kg and CO2e per gas and per month.
  const lookup = await loadGwpLookup();
  const recoveryLogs = await db.execute<{ refrigerant: string; month: string; kg: string; gwp: string | null }>(sql`
    SELECT refrigerant_type AS refrigerant, to_char(date_trunc('month', "timestamp"), 'YYYY-MM') AS month,
      COALESCE(SUM(amount), 0) AS kg, max(gwp) AS gwp
    FROM gas_usage_logs
    WHERE action_type = 'Recovery'
    GROUP BY 1, 2
  `);
  const recoveryRows = withCatalogueGwp(
    recoveryLogs.rows.map((r) => ({ refrigerant: r.refrigerant, month: r.month, kg: Number(r.kg), gwp: r.gwp === null ? null : Number(r.gwp) })),
    lookup,
  ) as Array<{ refrigerant: string; month: string; kg: number; gwp: number | null }>;
  const perGas = tco2eByGas(recoveryRows, mostRecovered.map((g) => g.refrigerant), lookup);
  const trendWithRecovery = monthlyRecovery(recoveryRows, monthlyTrend.map((m) => m.month), lookup).map((m, i) => ({ ...monthlyTrend[i], ...m }));

  return NextResponse.json({
    mostUsed,
    mostInstalled,
    mostRecovered: mostRecovered.map((g) => ({ ...g, tco2e: perGas[g.refrigerant] ?? 0 })),
    recoverySummary: recoverySummary(recoveryRows, lookup),
    classificationBreakdown,
    monthlyTrend: trendWithRecovery,
    unlinked,
  });
  } catch (error) {
    console.error('Refrigerant analytics failed', error);
    return NextResponse.json({ error: 'Could not load refrigerant analytics.' }, { status: 500 });
  }
}
