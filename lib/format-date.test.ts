import { describe, expect, it } from 'vitest';
import { daysSince, daysUntil, formatDay } from './format-date';

const NOW = Date.parse('2026-12-11T10:00:00Z');

describe('admin dates', () => {
  it('spells the month so it cannot be read the wrong way round', () => {
    expect(formatDay('2026-12-11')).toBe('11 Dec 2026');
    expect(formatDay(undefined)).toBe('—');
    expect(formatDay('nope')).toBe('—');
  });
  it('counts days to and since a date', () => {
    expect(daysUntil('2026-12-31', NOW)).toBe(20);
    expect(daysSince('2026-12-01T10:00:00Z', NOW)).toBe(10);
  });
});
