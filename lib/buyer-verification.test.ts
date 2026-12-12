import { describe, expect, it } from 'vitest';
import { refusalReason, verificationOutcome } from '@/lib/buyer-verification';

const now = new Date('2026-06-15T00:00:00Z');

describe('verificationOutcome', () => {
  it('passes only an active, unexpired registration', () => {
    expect(verificationOutcome({ status: 'active', expiryDate: '2027-01-01' }, now)).toBe('valid');
  });
  it.each(['inactive', 'pending', 'suspended', 'anything-else'])('refuses status %s even when unexpired', (status) => {
    expect(verificationOutcome({ status, expiryDate: '2027-01-01' }, now)).toBe('revoked');
  });
  it('refuses an expired or unreadable expiry date', () => {
    expect(verificationOutcome({ status: 'active', expiryDate: '2026-01-01' }, now)).toBe('expired');
    expect(verificationOutcome({ status: 'active', expiryDate: '' }, now)).toBe('expired');
  });
  it('refuses a missing record', () => {
    expect(verificationOutcome(undefined, now)).toBe('not_found');
  });
  it('explains why', () => {
    expect(refusalReason('revoked', 'pending')).toContain('pending');
    expect(refusalReason('revoked', 'inactive')).toContain('inactive');
    expect(refusalReason('not_found')).toBe('Technician not found.');
  });
});
