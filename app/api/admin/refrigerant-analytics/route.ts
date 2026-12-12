import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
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

  return NextResponse.json({
    mostUsed,
    mostInstalled,
    mostRecovered,
    classificationBreakdown,
    monthlyTrend,
    unlinked,
  });
  } catch (error) {
    console.error('Refrigerant analytics failed', error);
    return NextResponse.json({ error: 'Could not load refrigerant analytics.' }, { status: 500 });
  }
}
