import { describe, expect, it } from 'vitest';
import { describeScanMerge, mergeScanIntoForm, pickRefrigerantMatch } from './equipment-scan-merge';

const empty = { manufacturer: '', model: '', serialNumber: '', chargeKg: '', ratedPowerKw: '', voltageV: '', phase: '', coolingCapacityKw: '' };

describe('mergeScanIntoForm', () => {
  it('fills empty fields', () => {
    const r = mergeScanIntoForm(empty, { manufacturer: 'Daikin', model: 'FTX35', serialNumber: 'A1' });
    expect(r.values).toEqual({ ...empty, manufacturer: 'Daikin', model: 'FTX35', serialNumber: 'A1' });
    expect(r.filled).toEqual(['manufacturer', 'model', 'serialNumber']);
    expect(r.kept).toEqual([]);
  });
  it('keeps typed values and reports them', () => {
    const r = mergeScanIntoForm({ ...empty, model: 'Mine' }, { manufacturer: 'LG', model: 'Other' });
    expect(r.values.model).toBe('Mine');
    expect(r.filled).toEqual(['manufacturer']);
    expect(r.kept).toEqual(['model']);
  });
  it('ignores blank scan values and identical values', () => {
    const r = mergeScanIntoForm({ ...empty, model: 'X' }, { manufacturer: '  ', model: 'X' });
    expect(r.filled).toEqual([]);
    expect(r.kept).toEqual([]);
  });
});

describe('describeScanMerge', () => {
  it('lists filled and kept', () => {
    expect(describeScanMerge(['manufacturer', 'model'], ['serialNumber'])).toBe('Filled manufacturer and model. Kept your serial number.');
  });
  it('handles nothing', () => {
    expect(describeScanMerge([], [])).toMatch(/nothing new/);
  });
});

describe('mergeScanIntoForm electrical fields', () => {
  it('fills empty charge and keeps a typed voltage', () => {
    const r = mergeScanIntoForm({ ...empty, voltageV: '230' }, { chargeKg: '1.2', voltageV: '400' });
    expect(r.values.chargeKg).toBe('1.2');
    expect(r.filled).toEqual(['chargeKg']);
    expect(r.kept).toEqual(['voltageV']);
  });
});

describe('pickRefrigerantMatch', () => {
  const list = [{ ashraeCode: 'R-134a', odsName: null }, { ashraeCode: 'R-32', odsName: null }];
  it('matches regardless of dash, space and case', () => {
    expect(pickRefrigerantMatch(list, 'r32')).toBe(list[1]);
    expect(pickRefrigerantMatch(list, 'R 134A')).toBe(list[0]);
  });
  it('returns null with no exact match', () => {
    expect(pickRefrigerantMatch(list, 'R-290')).toBeNull();
    expect(pickRefrigerantMatch(list, '')).toBeNull();
  });
});
