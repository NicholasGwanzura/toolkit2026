import { describe, expect, it } from 'vitest';
import { applyJobType, applyPanels, applyProcessingMode } from './sizing-presets';
import type { SizingInputs } from '@/types/index';

const base = { jobType: 'FREEZER_ROOM', processingMode: 'FREEZING', freezeStorageTemp: -18, holdTargetTemp: 2, productTargetTempC: -18 } as unknown as SizingInputs;

describe('sizing presets', () => {
  it('sizes a cold room above freezing, even coming from a freezer', () => {
    const next = applyJobType(base, 'COLD_ROOM');
    expect(next.processingMode).toBe('HOLDING');
    expect(next.holdTargetTemp).toBe(2);
    expect(next.productTargetTempC).toBe(2);
  });
  it('sizes freezer job types below freezing', () => {
    const next = applyJobType(applyJobType(base, 'COLD_ROOM'), 'C60_FREEZER');
    expect(next.processingMode).toBe('FREEZING');
    expect(next.freezeStorageTemp).toBe(-25);
    expect(next.productTargetTempC).toBe(-25);
  });
  it('keeps the job temperature when storage mode is chosen', () => {
    expect(applyProcessingMode(base, 'HOLDING').holdTargetTemp).toBe(-18);
  });
  it('recomputes U-values when a panel changes', () => {
    const next = applyPanels({ ...base, insulationType: 'PU', wallPanelMm: 100, ceilingPanelMm: 100, floorInsulationMm: 100 } as SizingInputs, { wallPanelMm: 150 });
    expect(next.wallUValue).toBeCloseTo(1 / (0.17 + 0.15 / 0.023), 6);
    expect(next.ceilingUValue).toBeCloseTo(1 / (0.17 + 0.1 / 0.023), 6);
    expect(next.floorUValue).toBeCloseTo(1 / (0.17 + 0.15 / 1.4 + 0.1 / 0.023), 6);
  });
  it('lets a better insulation type lower the U-value', () => {
    const pu = applyPanels({ ...base, wallPanelMm: 100, ceilingPanelMm: 100, floorInsulationMm: 100 } as SizingInputs, { insulationType: 'PU' });
    const eps = applyPanels(pu, { insulationType: 'EPS' });
    expect(eps.wallUValue).toBeGreaterThan(pu.wallUValue);
  });
  it('clears a final product range when the mode or job type sets a new target', () => {
    const ranged = { productTargetTempC: -18, productTargetTempToC: -22, jobType: 'COLD_ROOM' } as unknown as SizingInputs;
    expect(applyProcessingMode(ranged, 'BLASTING').productTargetTempToC).toBeUndefined();
    expect(applyJobType(ranged, 'C40_FREEZER').productTargetTempToC).toBeUndefined();
  });
});
