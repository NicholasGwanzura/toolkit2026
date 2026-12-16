import { describe, expect, it } from 'vitest';
import { gasFamily } from './supplier-gases';

describe('gasFamily', () => {
  it('groups WhatGas chemical types into supplier families', () => {
    expect(gasFamily('Hydrochlorofluorocarbon (HCFC) ')).toBe('HCFC');
    expect(gasFamily('Hydrofluorocarbon (HFC)')).toBe('HFC');
    expect(gasFamily('Blend containing Hydrofluorocarbon (HFC)')).toBe('HFC');
    expect(gasFamily('Blend containing Hydrofluorocarbon (HFC) and Hydrofluoroolefin (HFO)')).toBe('HFC');
    expect(gasFamily('Hydrofluoroolefin (HFO)')).toBe('HFO');
    expect(gasFamily('Hydrocarbon (HC) ')).toBe('Natural');
    expect(gasFamily('Inorganic compound')).toBe('Natural');
    expect(gasFamily('Natural')).toBe('Natural');
    expect(gasFamily('HFC')).toBe('HFC');
    expect(gasFamily(null)).toBe('Other');
  });
});
