import { describe, expect, it } from 'vitest';
import { dayTimeLabel } from './session-utils';

// Harare is UTC+2, so 08:00Z is 10:00 CAT.
describe('dayTimeLabel', () => {
  it('shows the start time on the first day', () => {
    expect(dayTimeLabel({ startDate: '2026-12-23T08:00:00Z', endDate: '2026-12-23T12:00:00Z' } as never, '2026-12-23')).toBe('10:00');
  });
  it('shows Cont. on later days of a multi-day session', () => {
    expect(dayTimeLabel({ startDate: '2026-12-23T08:00:00Z', endDate: '2026-12-24T12:00:00Z' } as never, '2026-12-24')).toBe('Cont.');
  });
  it('shows All Day for a full-day session', () => {
    expect(dayTimeLabel({ startDate: '2026-12-23T22:00:00Z', endDate: '2026-12-24T21:59:00Z' } as never, '2026-12-24')).toBe('All Day');
  });
});
