import { describe, expect, it } from 'vitest';
import { validateSiteVisitFields } from '@/lib/site-visits';

const today = new Date('2026-12-16T10:00:00Z');
const good = { visitDate: '2026-12-15', officerName: 'Ann Officer', outcome: 'satisfactory', notes: 'Premises match the application.' };

describe('validateSiteVisitFields', () => {
  it('accepts a complete visit', () => {
    expect(validateSiteVisitFields(good, today)).toEqual({ ok: true, value: good });
  });
  it('requires notes, officer, a real date and a known outcome', () => {
    expect(validateSiteVisitFields({ ...good, notes: '  ' }, today)).toMatchObject({ ok: false });
    expect(validateSiteVisitFields({ ...good, officerName: '' }, today)).toMatchObject({ ok: false });
    expect(validateSiteVisitFields({ ...good, visitDate: '2026-02-31' }, today)).toMatchObject({ ok: false });
    expect(validateSiteVisitFields({ ...good, outcome: 'great' }, today)).toMatchObject({ ok: false });
  });
  it('rejects a future date', () => {
    expect(validateSiteVisitFields({ ...good, visitDate: '2026-12-30' }, today)).toMatchObject({ ok: false });
  });
});
