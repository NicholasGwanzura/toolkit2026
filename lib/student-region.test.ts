import { describe, expect, it } from 'vitest';
import { REGION_NOT_SPECIFIED, studentRegion } from './student-region';

describe('studentRegion', () => {
  it('uses the province that was collected', () => {
    expect(studentRegion({ province: ' Harare ' })).toBe('Harare');
  });
  it('never falls back to the institution', () => {
    expect(studentRegion(null)).toBe(REGION_NOT_SPECIFIED);
    expect(studentRegion({ province: '' })).toBe(REGION_NOT_SPECIFIED);
  });
});
