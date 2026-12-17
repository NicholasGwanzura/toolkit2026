import { describe, expect, it } from 'vitest';
import { reportAssumptions, reportInputGroups } from './sizing-report-rows';
import { DEFAULT_SIZING_INPUTS } from './sizing-defaults';
import { applyProcessingMode } from './sizing-presets';

describe('report rows', () => {
  const flat = (groups: ReturnType<typeof reportInputGroups>) => groups.flatMap((g) => g.rows).map(([k, v]) => `${k}: ${v}`).join('\n');
  it('prints the product end temperature that was entered, not a fixed -18', () => {
    const inputs = { ...applyProcessingMode(DEFAULT_SIZING_INPUTS, 'BLASTING'), productTargetTempC: -22 };
    expect(flat(reportInputGroups(inputs, -35, 4))).toContain('Temperature: 20°C to -22°C');
  });
  it('prints every group once with the room, site and product', () => {
    const groups = reportInputGroups(DEFAULT_SIZING_INPUTS, 2, 24);
    expect(groups.map((g) => g.title)).toEqual(['Job And Room', 'Envelope', 'Site', 'Product', 'Other Loads']);
    expect(flat(groups)).toContain('Room Size: 2.4 × 2.4 × 2.4 m');
    expect(flat(groups)).toContain('Site Pressure: 86 kPa');
  });
  it('states whether a margin was added', () => {
    expect(reportAssumptions(DEFAULT_SIZING_INPUTS, [])[1]).toMatch(/No design margin/);
    expect(reportAssumptions({ ...DEFAULT_SIZING_INPUTS, designMarginPct: 10 }, [])[1]).toMatch(/10%/);
  });
  it('carries the validation warnings into the assumptions', () => {
    expect(reportAssumptions(DEFAULT_SIZING_INPUTS, ['Check the airflow.'])).toContain('Check the airflow.');
  });
  it('prints a final product range with the midpoint the load used', () => {
    const inputs = { ...applyProcessingMode(DEFAULT_SIZING_INPUTS, 'BLASTING'), productTargetTempC: -18, productTargetTempToC: -22 };
    expect(flat(reportInputGroups(inputs, -35, 4))).toContain('Temperature: 20°C to -18 – -22°C (load at midpoint -20°C)');
  });
});
