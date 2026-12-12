import { describe, expect, it } from 'vitest';
import { applyJobType, applyProcessingMode } from './sizing-presets';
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
});
