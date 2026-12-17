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

describe('standard sizes', () => {
  it('sets a cold room to the 2.4 m block and keeps it editable', async () => {
    const { applyJobType, applyStandardSize, matchingStandardSize } = await import('./sizing-presets');
    const { DEFAULT_SIZING_INPUTS } = await import('./sizing-defaults');
    const room = applyJobType(DEFAULT_SIZING_INPUTS, 'COLD_ROOM');
    expect([room.roomLength, room.roomWidth, room.roomHeight]).toEqual([2.4, 2.4, 2.4]);
    expect(matchingStandardSize({ ...room, roomLength: 3 })).toBeUndefined();
    const c30 = applyStandardSize(room, 'C30');
    expect([c30.roomLength, c30.roomWidth, c30.roomHeight]).toEqual([2.2, 0.75, 1.05]);
    expect(matchingStandardSize(c30)?.id).toBe('C30');
  });
});

describe('other heat sources', () => {
  it('leaves lights, people and defrost out for C-series unless turned on', async () => {
    const { applyJobType } = await import('./sizing-presets');
    const { computeSizingResults } = await import('./sizing-results');
    const { DEFAULT_SIZING_INPUTS } = await import('./sizing-defaults');
    const c40 = { ...applyJobType(DEFAULT_SIZING_INPUTS, 'C40_FREEZER'), internalLoadKw: 2, defrostHeaterPowerKw: 3 };
    expect(c40.includeOtherHeat).toBe(false);
    const off = computeSizingResults(c40, true);
    const on = computeSizingResults({ ...c40, includeOtherHeat: true }, true);
    expect(on.totalKw).toBeGreaterThan(off.totalKw);
    expect(applyJobType(DEFAULT_SIZING_INPUTS, 'COLD_ROOM').includeOtherHeat).toBe(true);
  });
});

describe('batch capacity', () => {
  it('uses the C40 rated 200 kg and scales other C sizes by volume', async () => {
    const { applyJobType, applyStandardSize, batchCapacity } = await import('./sizing-presets');
    const { DEFAULT_SIZING_INPUTS } = await import('./sizing-defaults');
    const c40 = applyJobType(DEFAULT_SIZING_INPUTS, 'C40_FREEZER');
    expect(batchCapacity(c40)).toEqual({ permissibleKg: 200, averageKg: 20, source: 'rated' });
    expect(c40.productMass).toBe(200);
    const c60 = applyStandardSize(c40, 'C60');
    expect(batchCapacity(c60)?.source).toBe('estimated');
    expect(batchCapacity(c60)!.permissibleKg).toBeGreaterThan(200);
    expect(batchCapacity(applyJobType(DEFAULT_SIZING_INPUTS, 'COLD_ROOM'))).toBeNull();
  });
});

describe('C90 size', () => {
  it('uses the rated 300 kg', async () => {
    const { applyJobType, batchCapacity } = await import('./sizing-presets');
    const { DEFAULT_SIZING_INPUTS } = await import('./sizing-defaults');
    const c90 = applyJobType(DEFAULT_SIZING_INPUTS, 'C90_FREEZER');
    expect([c90.roomLength, c90.roomWidth, c90.roomHeight]).toEqual([2.2, 0.8, 1.0]);
    expect(batchCapacity(c90)).toEqual({ permissibleKg: 300, averageKg: 30, source: 'rated' });
  });
});
