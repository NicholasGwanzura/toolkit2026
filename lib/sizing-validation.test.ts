import { describe, expect, it } from 'vitest';
import { validateSizingInputs } from './sizing-validation';
import { DEFAULT_SIZING_INPUTS } from './sizing-defaults';
import { applyProcessingMode } from './sizing-presets';
import type { SizingInputs } from '@/types/index';

const withInputs = (patch: Partial<SizingInputs>): SizingInputs => ({ ...DEFAULT_SIZING_INPUTS, ...patch });

describe('sizing validation', () => {
  it('accepts the defaults', () => {
    const v = validateSizingInputs(DEFAULT_SIZING_INPUTS);
    expect(v.valid).toBe(true);
    expect(v.issues).toEqual([]);
  });
  it('rejects zero, negative and NaN dimensions', () => {
    for (const bad of [0, -3, Number.NaN]) {
      expect(validateSizingInputs(withInputs({ roomWidth: bad })).valid).toBe(false);
    }
    expect(validateSizingInputs(withInputs({ roomHeight: 40 })).fieldErrors.roomHeight).toMatch(/between 0.5 and 15/);
  });
  it('rejects temperatures that would break the psychrometrics', () => {
    expect(validateSizingInputs(withInputs({ ambientTemp: 300 })).fieldErrors.ambientTemp).toBeDefined();
    expect(validateSizingInputs(withInputs({ holdTargetTemp: -300 })).fieldErrors.roomTempC).toBeDefined();
  });
  it('checks the room temperature for the active mode', () => {
    const blast = applyProcessingMode(DEFAULT_SIZING_INPUTS, 'BLASTING');
    expect(validateSizingInputs({ ...blast, blastAirTemp: -35 }).valid).toBe(true);
    expect(validateSizingInputs({ ...blast, blastAirTemp: 40 }).fieldErrors.roomTempC).toBeDefined();
  });
  it('rejects humidity outside 0 to 100, pressure outside 60 to 110 and a water fraction above 1', () => {
    expect(validateSizingInputs(withInputs({ ambientRH: 120 })).fieldErrors.ambientRH).toBeDefined();
    expect(validateSizingInputs(withInputs({ holdRH: -1 })).fieldErrors.holdRH).toBeDefined();
    expect(validateSizingInputs(withInputs({ sitePressureKpa: 130 })).fieldErrors.sitePressureKpa).toBeDefined();
    expect(validateSizingInputs(withInputs({ productWaterFraction: 1.5 })).fieldErrors.productWaterFraction).toBeDefined();
  });
  it('rejects a product that would have to warm up', () => {
    expect(validateSizingInputs(withInputs({ productTemp: 2, productTargetTempC: 10 })).fieldErrors.productTargetTempC).toMatch(/warmer/);
  });
  it('uses the pull-down time for storage and the cycle length for blasting', () => {
    expect(validateSizingInputs(withInputs({ loadingTimeHours: 0 })).fieldErrors.loadingTimeHours).toBeDefined();
    const blast = applyProcessingMode(DEFAULT_SIZING_INPUTS, 'BLASTING');
    expect(validateSizingInputs({ ...blast, loadingTimeHours: 0 }).valid).toBe(true);
    expect(validateSizingInputs({ ...blast, blastCycleDurationMinutes: 0 }).fieldErrors.blastCycleDurationMinutes).toBe('Blast cycle duration must be between 0.1 and 24 h.');
  });
  it('rejects defrost that adds up to more than a day', () => {
    expect(validateSizingInputs(withInputs({ holdDefrostCyclesPerDay: 24, holdDefrostDurationMin: 120 })).valid).toBe(false);
  });
  it('rejects a zero U-value', () => {
    expect(validateSizingInputs(withInputs({ wallUValue: 0 })).valid).toBe(false);
  });
  it('warns, without blocking, when the room is warmer than outside', () => {
    const v = validateSizingInputs(withInputs({ ambientTemp: 0, holdTargetTemp: 2, productTemp: 10 }));
    expect(v.valid).toBe(true);
    expect(v.warnings.join(' ')).toMatch(/at or above the outdoor/);
  });
  it('warns when the product is told to go colder than the room', () => {
    const v = validateSizingInputs(withInputs({ productTargetTempC: -18 }));
    expect(v.warnings.join(' ')).toMatch(/colder than the room/);
  });
  it('no longer asks for infiltration airflow', () => {
    expect(validateSizingInputs(DEFAULT_SIZING_INPUTS).warnings.join(' ')).not.toMatch(/nfiltration/);
  });
  it('checks the limits at both ends of a final product range', () => {
    expect(validateSizingInputs(withInputs({ productTargetTempToC: -130 })).fieldErrors.productTargetTempC).toMatch(/both ends of the range/);
    expect(validateSizingInputs(withInputs({ productTargetTempC: 2, productTargetTempToC: 1 })).fieldErrors.productTargetTempC).toBeUndefined();
  });
  it('refuses a range whose warm end is above the entering temperature', () => {
    expect(validateSizingInputs(withInputs({ productTemp: 20, productTargetTempC: 2, productTargetTempToC: 25 })).fieldErrors.productTargetTempC).toMatch(/warmer than the entering/);
  });
});
