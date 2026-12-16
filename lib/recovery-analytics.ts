// Recovered refrigerant per gas and per month, with the CO2e it kept out of the atmosphere. Pure, for testing.
import { emissionsAvoidedTonnes, totalKg, unknownGwpGases, type RecoveryRow } from './recovery-emissions';
import { normalizeRefrigerantName } from './whatgas/analytics-helpers';

type Lookup = (refrigerant: string) => number | undefined;

export interface RecoverySummary {
  totalKg: number;
  tco2e: number;
  unknownGwpGases: Array<{ gas: string; kg: number }>;
}

/** Tonnes CO2e for each gas in `gases` (display names), from the rows recovered. Gases without a GWP get 0. */
export function tco2eByGas(rows: RecoveryRow[], gases: string[], lookup: Lookup): Record<string, number> {
  const out: Record<string, number> = {};
  for (const gas of gases) {
    out[gas] = emissionsAvoidedTonnes(rows.filter((row) => normalizeRefrigerantName(row.refrigerant) === gas), lookup);
  }
  return out;
}

export function recoverySummary(rows: RecoveryRow[], lookup: Lookup): RecoverySummary {
  return { totalKg: totalKg(rows), tco2e: emissionsAvoidedTonnes(rows, lookup), unknownGwpGases: unknownGwpGases(rows, lookup) };
}

/** Recovered kg and tCO2e for each month key ("2026-07") in `months`; months with nothing are zero. */
export function monthlyRecovery(
  rows: Array<RecoveryRow & { month: string }>,
  months: string[],
  lookup: Lookup,
): Array<{ month: string; recoveredKg: number; recoveredTco2e: number }> {
  return months.map((month) => {
    const inMonth = rows.filter((row) => row.month === month);
    return { month, recoveredKg: totalKg(inMonth), recoveredTco2e: emissionsAvoidedTonnes(inMonth, lookup) };
  });
}
