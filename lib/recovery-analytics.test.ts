import { describe, expect, it } from 'vitest';
import { monthlyRecovery, recoverySummary, tco2eByGas } from './recovery-analytics';

import { buildGwpLookup } from './gwp-catalogue';

const lookup = buildGwpLookup([{ ashraeCode: 'R-410A', odsName: null, gwp: '2088' }, { ashraeCode: 'R-134a', odsName: null, gwp: '1430' }]);
const rows = [
  { refrigerant: 'R-410A', kg: 10, gwp: 2088, month: '2026-11' },
  { refrigerant: 'r410a', kg: 5, gwp: null, month: '2026-12' },
  { refrigerant: 'R-999', kg: 3, gwp: null, month: '2026-12' },
];

describe('recovery analytics', () => {
  it('sums tCO2e per display name, merging spellings', () => {
    expect(tco2eByGas(rows, ['R-410A', 'R-999'], lookup)).toEqual({ 'R-410A': 31.3, 'R-999': 0 });
  });

  it('summarises totals and names gases with no GWP', () => {
    expect(recoverySummary(rows, lookup)).toEqual({ totalKg: 18, tco2e: 31.3, unknownGwpGases: [{ gas: 'R-999', kg: 3 }] });
  });

  it('buckets by month with zeros for empty months', () => {
    expect(monthlyRecovery(rows, ['2026-10', '2026-11', '2026-12'], lookup)).toEqual([
      { month: '2026-10', recoveredKg: 0, recoveredTco2e: 0 },
      { month: '2026-11', recoveredKg: 10, recoveredTco2e: 20.9 },
      { month: '2026-12', recoveredKg: 8, recoveredTco2e: 10.4 },
    ]);
  });
});
