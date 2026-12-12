import { describe, expect, it } from 'vitest';
import { DEFAULT_SIZING_INPUTS } from './sizing-defaults';
import { applyProcessingMode } from './sizing-presets';
import { EMPTY_RESULTS, computeSizingResults, loadBreakdown, productLoadHoursOf, roomTempOf } from './sizing-results';

describe('sizing results', () => {
  it('uses the room temperature of the active mode', () => {
    expect(roomTempOf(DEFAULT_SIZING_INPUTS)).toBe(2);
    expect(roomTempOf(applyProcessingMode(DEFAULT_SIZING_INPUTS, 'BLASTING'))).toBe(-35);
    expect(roomTempOf({ ...DEFAULT_SIZING_INPUTS, processingMode: 'FREEZING', freezeStorageTemp: -22 })).toBe(-22);
  });
  it('pulls blasting down over the blast cycle, not the loading period', () => {
    const blast = { ...applyProcessingMode(DEFAULT_SIZING_INPUTS, 'BLASTING'), blastCycleDurationMinutes: 180 };
    expect(productLoadHoursOf(blast)).toBe(3);
    expect(productLoadHoursOf(DEFAULT_SIZING_INPUTS)).toBe(24);
  });
  it('returns zeros for invalid inputs and a load for valid ones', () => {
    expect(computeSizingResults(DEFAULT_SIZING_INPUTS, false)).toBe(EMPTY_RESULTS);
    const r = computeSizingResults(DEFAULT_SIZING_INPUTS, true);
    expect(r.productKw).toBeCloseTo(3.333, 3);
    expect(r.totalKw).toBeGreaterThan(4);
  });
  it('splits the design total into shares that add to 100%', () => {
    const r = computeSizingResults({ ...DEFAULT_SIZING_INPUTS, infiltrationAirflowM3h: 500, designMarginPct: 10 }, true);
    const items = loadBreakdown(r);
    expect(items.reduce((sum, item) => sum + item.kw, 0)).toBeCloseTo(r.totalKw, 9);
    expect(items.reduce((sum, item) => sum + item.sharePct, 0)).toBeCloseTo(100, 6);
  });
  it('has no shares when there is no load', () => {
    expect(loadBreakdown(EMPTY_RESULTS).every((item) => item.sharePct === 0)).toBe(true);
  });
});
