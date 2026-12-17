import { describe, expect, it } from 'vitest';
import { DEFAULT_SIZING_INPUTS } from './sizing-defaults';
import { applyProcessingMode } from './sizing-presets';
import { EMPTY_RESULTS, computeSizingResults, loadBreakdown, productLoadHoursOf, productTargetRangeOf, roomTempOf } from './sizing-results';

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
  it('takes the ceiling temperature from the outdoor air, ignoring any stored value', () => {
    const hot = computeSizingResults({ ...DEFAULT_SIZING_INPUTS, ambientTemp: 40, ceilingBoundaryTempC: 0 }, true);
    const mild = computeSizingResults({ ...DEFAULT_SIZING_INPUTS, ambientTemp: 20, ceilingBoundaryTempC: 99 }, true);
    expect(hot.ceilingTransmissionKw).toBeGreaterThan(mild.ceilingTransmissionKw);
    const same = computeSizingResults({ ...DEFAULT_SIZING_INPUTS, ambientTemp: 30, ceilingBoundaryTempC: -20 }, true);
    const other = computeSizingResults({ ...DEFAULT_SIZING_INPUTS, ambientTemp: 30, ceilingBoundaryTempC: 60 }, true);
    expect(same.ceilingTransmissionKw).toBe(other.ceilingTransmissionKw);
  });
  it('returns zeros for invalid inputs and a load for valid ones', () => {
    expect(computeSizingResults(DEFAULT_SIZING_INPUTS, false)).toBe(EMPTY_RESULTS);
    const r = computeSizingResults(DEFAULT_SIZING_INPUTS, true);
    expect(r.productKw).toBeCloseTo(3.333, 3);
    expect(r.totalKw).toBeGreaterThan(r.productKw);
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
  it('reads the final product temperature as a range, in either order', () => {
    expect(productTargetRangeOf({ productTargetTempC: -18 })).toEqual({ warm: -18, cold: -18, mid: -18, isRange: false });
    expect(productTargetRangeOf({ productTargetTempC: -22, productTargetTempToC: -18 })).toEqual({ warm: -18, cold: -22, mid: -20, isRange: true });
  });
  it('calculates the product load at the midpoint of the range', () => {
    const blast = applyProcessingMode(DEFAULT_SIZING_INPUTS, 'BLASTING');
    const ranged = computeSizingResults({ ...blast, productTargetTempC: -18, productTargetTempToC: -22 }, true);
    const atMid = computeSizingResults({ ...blast, productTargetTempC: -20 }, true);
    expect(ranged.productKw).toBeCloseTo(atMid.productKw, 9);
  });
});
