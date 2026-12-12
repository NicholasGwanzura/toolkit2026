import { describe, expect, it } from 'vitest';
import { technicianVerdict } from '@/lib/verification-status';
import { refusalReason, verificationOutcome } from '@/lib/buyer-verification';

const now = new Date('2026-06-15T00:00:00Z');

describe('verificationOutcome', () => {
  it('passes only an active, unexpired registration', () => {
    expect(verificationOutcome({ status: 'active', expiryDate: '2027-01-01' }, now)).toBe('valid');
  });
  it('calls only a suspended registration revoked', () => {
    expect(verificationOutcome({ status: 'suspended', expiryDate: '2027-01-01' }, now)).toBe('revoked');
  });
  it.each(['inactive', 'pending', 'anything-else'])('refuses status %s as not verified, never revoked', (status) => {
    expect(verificationOutcome({ status, expiryDate: '2027-01-01' }, now)).toBe('not_verified');
  });
  it('refuses an expired registration, and one with no expiry date as not verified', () => {
    expect(verificationOutcome({ status: 'active', expiryDate: '2026-01-01' }, now)).toBe('expired');
    expect(verificationOutcome({ status: 'active', expiryDate: '' }, now)).toBe('not_verified');
  });
  it('agrees with the public portal verdict on the boundary dates', () => {
    const cases = [
      new Date('2026-06-15T21:59:59Z'), // last second of the expiry day in Harare
      new Date('2026-06-15T22:00:01Z'), // first second after
      new Date('2026-06-14T10:00:00Z'),
      new Date('2026-06-16T10:00:00Z'),
    ];
    for (const at of cases) {
      for (const status of ['active', 'suspended', 'pending', 'inactive']) {
        const holder = { status, expiryDate: '2026-06-15' };
        const portalOk = technicianVerdict(holder, at).verified;
        expect(verificationOutcome(holder, at) === 'valid', `${status} @ ${at.toISOString()}`).toBe(portalOk);
      }
    }
    expect(verificationOutcome({ status: 'active', expiryDate: '2026-06-15' }, cases[0])).toBe('valid');
    expect(verificationOutcome({ status: 'active', expiryDate: '2026-06-15' }, cases[1])).toBe('expired');
  });
  it('refuses a missing record', () => {
    expect(verificationOutcome(undefined, now)).toBe('not_found');
  });
  it('explains why', () => {
    expect(refusalReason('not_verified', 'pending')).toContain('pending');
    expect(refusalReason('not_verified', 'inactive')).toContain('inactive');
    expect(refusalReason('not_found')).toBe('Technician not found.');
  });
});
