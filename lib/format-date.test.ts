import { describe, expect, it } from 'vitest';
import { formatDateTime } from './format-date';

describe('formatDateTime', () => {
  it('puts a space between day, month and year', () => {
    const text = formatDateTime(new Date(2026, 9, 28, 12, 30));
    expect(text).toBe('28 Oct 2026, 12:30');
  });
  it('shows a dash for missing or invalid dates', () => {
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime('nope')).toBe('—');
  });
});
