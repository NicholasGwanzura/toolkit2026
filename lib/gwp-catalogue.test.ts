import { describe, expect, it } from 'vitest';
import { buildGwpLookup, describeUnknownGwp, parseGwp } from './gwp-catalogue';

const lookup = buildGwpLookup([
  { ashraeCode: 'R-134a', odsName: 'HFC-134a', gwp: '1430' },
  { ashraeCode: 'R-410A', odsName: null, gwp: '2,088' },
  { ashraeCode: 'R-717', odsName: 'Ammonia', gwp: '0' },
  { ashraeCode: 'R-999', odsName: null, gwp: '' },
]);

describe('buildGwpLookup', () => {
  it('matches however the code was typed', () => {
    for (const name of ['R-134a', 'r134A', '134a', 'HFC-134a']) expect(lookup(name), name).toBe(1430);
    expect(lookup('R410A')).toBe(2088);
  });
  it('keeps a real zero apart from an unknown gas', () => {
    expect(lookup('R-717')).toBe(0);
    expect(lookup('R-999')).toBeUndefined();
    expect(lookup('Mystery')).toBeUndefined();
  });
});

describe('parseGwp', () => {
  it('accepts plain numbers only', () => {
    expect(parseGwp(' 675 ')).toBe(675);
    expect(parseGwp('<1')).toBeUndefined();
    expect(parseGwp(null)).toBeUndefined();
  });
});

describe('describeUnknownGwp', () => {
  it('names each gas and quantity', () => {
    expect(describeUnknownGwp([{ gas: 'R-999', kg: 55 }, { gas: 'Mystery', kg: 3 }])).toBe('55 kg of R-999, 3 kg of Mystery');
  });
});
