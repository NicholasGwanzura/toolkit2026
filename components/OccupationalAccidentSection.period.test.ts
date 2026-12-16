import { describe, expect, it } from 'vitest';
import { withinPeriod } from './OccupationalAccidentSection';

const now = new Date('2026-12-16T12:00:00');

describe('incident time filter', () => {
  it('keeps everything for All Time', () => {
    expect(withinPeriod('2019-01-01', 'all', now)).toBe(true);
  });
  it('counts the last 7 days including today', () => {
    expect(withinPeriod('2026-12-10', '7d', now)).toBe(true);
    expect(withinPeriod('2026-12-09', '7d', now)).toBe(false);
  });
  it('handles 30 days and 3 months', () => {
    expect(withinPeriod('2026-11-17', '30d', now)).toBe(true);
    expect(withinPeriod('2026-11-16', '30d', now)).toBe(false);
    expect(withinPeriod('2026-09-18', '90d', now)).toBe(true);
  });
  it('limits This Year to the current calendar year', () => {
    expect(withinPeriod('2026-01-02', 'year', now)).toBe(true);
    expect(withinPeriod('2025-12-31', 'year', now)).toBe(false);
  });
  it('drops unreadable dates when a period is chosen', () => {
    expect(withinPeriod('not a date', '30d', now)).toBe(false);
  });
});
