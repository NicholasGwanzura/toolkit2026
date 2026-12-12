import { describe, expect, it } from 'vitest';
import { settleNumber } from './NumberInput';

describe('settleNumber', () => {
  it('restores the old value when the field is left empty', () => {
    expect(settleNumber('', 0.1)).toBeNull();
    expect(settleNumber('-')).toBeNull();
  });
  it('allows negatives and applies the minimum only on leaving', () => {
    expect(settleNumber('-18')).toBe(-18);
    expect(settleNumber('5', 40)).toBe(40);
  });
});
