import { describe, expect, it } from 'vitest';
import { allChecksTicked, canProceed, isReasonValid, parseReason } from './review-modal';

describe('review modal rules', () => {
  it('requires every check ticked', () => {
    expect(allChecksTicked([], new Set())).toBe(true);
    expect(allChecksTicked(['a', 'b'], new Set(['a']))).toBe(false);
    expect(allChecksTicked(['a', 'b'], new Set(['a', 'b']))).toBe(true);
  });
  it('requires a reason of at least 5 characters', () => {
    expect(isReasonValid('  ok ')).toBe(false);
    expect(isReasonValid('good enough')).toBe(true);
  });
  it('gates each step', () => {
    const base = { checkIds: ['a'], ticked: new Set<string>(), choice: null as string | null, reason: '' };
    expect(canProceed(0, base)).toBe(true);
    expect(canProceed(1, base)).toBe(false);
    expect(canProceed(2, { ...base, choice: 'approve', reason: 'fine reason' })).toBe(true);
    expect(canProceed(2, { ...base, choice: null, reason: 'fine reason' })).toBe(false);
  });
  it('parses request reasons', () => {
    expect(parseReason(undefined)).toEqual({});
    expect(parseReason(' hi there ')).toEqual({ reason: 'hi there' });
    expect(parseReason('x'.repeat(2001)).error).toBeTruthy();
    expect(parseReason(5).error).toBeTruthy();
  });
});
