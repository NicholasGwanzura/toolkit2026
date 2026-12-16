import { describe, expect, it } from 'vitest';
import { checkSiteVisitGate, waitingReason } from './two-step-review';

describe('site visit gate', () => {
  it('blocks recommending with 409 when no visit is recorded', () => {
    expect(checkSiteVisitGate(null)).toEqual({ ok: false, httpStatus: 409, message: 'Record a site visit before recommending this supplier to NOU.' });
  });

  it('blocks when the latest visit failed', () => {
    const result = checkSiteVisitGate('failed');
    expect(result).toMatchObject({ ok: false, httpStatus: 409 });
  });

  it('allows satisfactory and issues-found visits', () => {
    expect(checkSiteVisitGate('satisfactory')).toEqual({ ok: true });
    expect(checkSiteVisitGate('issues-found')).toEqual({ ok: true });
  });
});

describe('waitingReason with the site visit', () => {
  it('says the visit is missing for a supplier without one', () => {
    expect(waitingReason('supplier', { status: 'submitted', siteVisitRecorded: false })).toBe("Why it's waiting: site visit not yet recorded");
  });

  it('falls back to the normal reason once a visit exists or for other kinds', () => {
    expect(waitingReason('supplier', { status: 'submitted', siteVisitRecorded: true })).toBe('Waiting for HEVACRAZ review.');
    expect(waitingReason('technician', { status: 'submitted', siteVisitRecorded: false })).toBe('Waiting for HEVACRAZ review.');
  });

  it('keeps the email and NOU return reasons ahead of the visit', () => {
    expect(waitingReason('supplier', { status: 'submitted', emailUnconfirmed: true, siteVisitRecorded: false })).toMatch(/Email not confirmed/);
    expect(waitingReason('supplier', { status: 'under-review', nouReturnNote: 'Check tax', siteVisitRecorded: false })).toBe('Returned by NOU: Check tax');
  });
});
