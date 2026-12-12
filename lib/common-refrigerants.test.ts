import { describe, expect, it } from 'vitest';
import { findCommonRefrigerant, registryId, safetyClassFor, searchCommonRefrigerants, describeSafetyClass } from './common-refrigerants';

describe('common refrigerants', () => {
  it('can be searched offline by code or name', () => {
    expect(searchCommonRefrigerants('r290')[0].ashraeCode).toBe('R-290');
    expect(searchCommonRefrigerants('propane').map((r) => r.ashraeCode)).toContain('R-290');
  });
  it('are not mistaken for registry records', () => {
    expect(registryId(searchCommonRefrigerants('R-32')[0])).toBeUndefined();
    expect(registryId({ id: 12 })).toBe(12);
  });
  it('derive the safety class from the gas, never defaulting to A1', () => {
    expect(safetyClassFor({ ashraeCode: 'R-290', ashraeSafetyGroup: null })).toBe('A3');
    expect(safetyClassFor({ ashraeCode: 'R-32', ashraeSafetyGroup: 'A2L' })).toBe('A2L');
    expect(safetyClassFor({ ashraeCode: 'R-9999', ashraeSafetyGroup: null })).toBeUndefined();
    expect(safetyClassFor(null)).toBeUndefined();
    expect(findCommonRefrigerant('R-717')?.safetyClass).toBe('B2L');
  });
});

describe('describeSafetyClass', () => {
  it('words toxicity and flammability from the group', () => {
    expect(describeSafetyClass('A3')).toEqual({ toxicity: 'Lower toxicity', flammability: 'Higher flammability' });
    expect(describeSafetyClass('B2L').toxicity).toBe('Higher toxicity');
    expect(describeSafetyClass('A1').flammability).toBe('No flame propagation');
  });
});
