import { describe, expect, it } from 'vitest';
import { certificateVerdict, cocLookupErrors, matchTechnicians, technicianVerdict } from './verification-status';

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

  it('rejects a certificate whose holder is suspended', () => {
    const verdict = certificateVerdict(valid, { status: 'suspended', expiryDate: '2027-01-01' }, now);
    expect(verdict).toMatchObject({ verified: false, label: 'Holder suspended' });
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
