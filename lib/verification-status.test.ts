import { describe, expect, it } from 'vitest';
import {
  certificateVerdict,
  cocLookupErrors,
  cocVerdict,
  daysUntilExpiry,
  describeExpiry,
  expiryEndTime,
  expiryState,
  harareDate,
  matchTechnicians,
  technicianVerdict,
} from './verification-status';

const now = new Date('2026-06-15T12:00:00Z');

describe('technicianVerdict', () => {
  it('verifies only an active, unexpired record', () => {
    expect(technicianVerdict({ status: 'active', expiryDate: '2027-01-01' }, now).verified).toBe(true);
  });

  it.each([
    ['suspended', 'Suspended'],
    ['inactive', 'Inactive'],
    ['pending', 'Pending'],
  ])('does not verify a %s record', (status, label) => {
    expect(technicianVerdict({ status, expiryDate: '2027-01-01' }, now)).toMatchObject({ verified: false, label });
  });

  it('does not verify an expired or undated active record', () => {
    expect(technicianVerdict({ status: 'active', expiryDate: '2026-06-14' }, now).label).toBe('Expired');
    expect(technicianVerdict({ status: 'active', expiryDate: '' }, now).verified).toBe(false);
  });

  it('is still valid on the expiry day', () => {
    expect(technicianVerdict({ status: 'active', expiryDate: '2026-06-15' }, now).verified).toBe(true);
  });
});

describe('certificateVerdict', () => {
  const valid = { status: 'valid', expiryDate: '2027-01-01T00:00:00.000Z' };

  it('verifies a valid certificate in date', () => {
    expect(certificateVerdict(valid, null, now).verified).toBe(true);
  });

  it('rejects revoked, expired and stale-valid certificates', () => {
    expect(certificateVerdict({ ...valid, status: 'revoked' }, null, now).label).toBe('Revoked');
    expect(certificateVerdict({ ...valid, status: 'expired' }, null, now).label).toBe('Expired');
    expect(certificateVerdict({ status: 'valid', expiryDate: '2025-01-01' }, null, now).label).toBe('Expired');
  });

  it('reports a revoked certificate as revoked, with its date and reason, even when in date', () => {
    const verdict = certificateVerdict({ ...valid, status: 'revoked', revokedAt: '2026-03-02T08:00:00.000Z', revokedReason: 'Issued in error' }, null, now);
    expect(verdict).toMatchObject({ verified: false, tone: 'invalid', label: 'Revoked' });
    expect(verdict.summary).toContain('2026-03-02');
    expect(verdict.summary).toContain('Issued in error');
  });

  it('rejects a certificate whose holder is suspended', () => {
    const verdict = certificateVerdict(valid, { status: 'suspended', expiryDate: '2027-01-01' }, now);
    expect(verdict).toMatchObject({ verified: false, label: 'Holder suspended' });
  });
});

describe('the one expiry rule (Africa/Harare, end of the expiry date)', () => {
  it('is good through the last day and expired one second into the next, in Harare time', () => {
    // 23:59:59 in Harare is 21:59:59Z; the next second is already the following Harare day.
    expect(expiryState('2026-06-15', new Date('2026-06-15T21:59:59Z'))).toBe('in_date');
    expect(expiryState('2026-06-15', new Date('2026-06-15T22:00:01Z'))).toBe('expired');
    expect(technicianVerdict({ status: 'active', expiryDate: '2026-06-15' }, new Date('2026-06-15T21:59:59Z')).verified).toBe(true);
    expect(technicianVerdict({ status: 'active', expiryDate: '2026-06-15' }, new Date('2026-06-15T22:00:01Z')).label).toBe('Expired');
  });
  it('treats no expiry date, or an unreadable one, as not verified', () => {
    for (const value of [undefined, null, '', 'not a date']) expect(expiryState(value as string)).toBe('none');
    expect(technicianVerdict({ status: 'active', expiryDate: '' }, now).label).toBe('Not verified');
    expect(expiryEndTime('')).toBeNull();
  });
  it('reads a timestamp as the Harare calendar day it falls on', () => {
    expect(harareDate('2026-06-15T22:30:00Z')).toBe('2026-06-16');
    expect(harareDate('2026-06-15T21:30:00Z')).toBe('2026-06-15');
  });
  it('handles a leap day', () => {
    expect(expiryState('2028-02-29', new Date('2028-02-29T10:00:00Z'))).toBe('in_date');
    expect(expiryState('2028-02-29', new Date('2028-02-29T22:00:01Z'))).toBe('expired');
    expect(daysUntilExpiry('2028-03-01', new Date('2028-02-28T10:00:00Z'))).toBe(2);
  });
  it('counts days in Harare time', () => {
    expect(daysUntilExpiry('2026-06-20', now)).toBe(5);
    expect(describeExpiry('2026-06-20', now)).toBe('Expires in 5 days');
    expect(describeExpiry('2026-06-16', now)).toBe('Expires in 1 day');
    expect(describeExpiry('2026-06-15', now)).toBe('Expires today');
    expect(describeExpiry('2026-06-12', now)).toBe('Expired 3 days ago');
    expect(describeExpiry('', now)).toBeNull();
  });
});

describe('cocVerdict', () => {
  const good = { status: 'active', expiryDate: '2027-01-01' };
  it('is plain valid only when the issuing technician is in good standing', () => {
    expect(cocVerdict({ status: 'approved' }, good, now)).toMatchObject({ verified: true, tone: 'verified' });
  });
  it('warns, not green, when the technician is suspended, revoked-equivalent or expired', () => {
    for (const holder of [{ status: 'suspended', expiryDate: '2027-01-01' }, { status: 'active', expiryDate: '2026-01-01' }, { status: 'inactive', expiryDate: '2027-01-01' }]) {
      const verdict = cocVerdict({ status: 'approved' }, holder, now);
      expect(verdict).toMatchObject({ verified: false, tone: 'warning', label: 'Approved at Time of Issue' });
      expect(verdict.summary.toLowerCase()).toContain('approved at the time of review');
    }
  });
  it('does not verify an unapproved or revoked certificate', () => {
    expect(cocVerdict({ status: 'submitted' }, good, now).verified).toBe(false);
    expect(cocVerdict({ status: 'revoked' }, good, now).label).toBe('Revoked');
  });
});

describe('matchTechnicians', () => {
  const rows = [
    { name: 'Tendai Moyo', registrationNumber: 'ZIM/1' },
    { name: 'Tendai Ncube', registrationNumber: 'ZIM/2' },
  ];

  it('returns every name match', () => {
    expect(matchTechnicians('tendai', 'name', rows)).toHaveLength(2);
  });

  it('matches a name by the start of any word, not the middle', () => {
    expect(matchTechnicians('moyo', 'name', rows)).toEqual([rows[0]]);
    expect(matchTechnicians('tendai m', 'name', rows)).toEqual([rows[0]]);
    expect(matchTechnicians('ndai', 'name', rows)).toEqual([]);
  });

  it('matches a registration number after normalising spacing, dashes and case', () => {
    const spaced = [{ name: 'A B', registrationNumber: 'ZIM/TECH/2023/001' }];
    expect(matchTechnicians(' zim / tech / 2023 / 001 ', 'registration', spaced)).toEqual(spaced);
    expect(matchTechnicians('ZIM\u2044TECH\u20442023\u2044001', 'registration', spaced)).toEqual(spaced);
  });

  it('matches a registration number exactly', () => {
    expect(matchTechnicians('zim/2', 'registration', rows)).toEqual([rows[1]]);
    expect(matchTechnicians('zim', 'registration', rows)).toEqual([]);
  });
});

describe('cocLookupErrors', () => {
  it('names each missing field', () => {
    expect(cocLookupErrors('COC-1', '').token).toBeTruthy();
    expect(cocLookupErrors('', 'abc').number).toBeTruthy();
    expect(cocLookupErrors('COC-1', 'abc')).toEqual({});
  });
});
