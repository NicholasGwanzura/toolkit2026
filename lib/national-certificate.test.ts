import { describe, expect, it } from 'vitest';
import {
  certificateExpiryFor,
  formatCertificateNumber,
  formatLongDate,
  isNationalCertificateNumber,
  kindFromNumber,
  nationalCertificateStatus,
  nationalCertificateVerdict,
  nextSequence,
  parseSequence,
  verificationPath,
  verificationUrl,
  verifyHomeUrl,
} from './national-certificate';

describe('certificate numbers', () => {
  it('formats certificates and ID card serials with a padded sequence', () => {
    expect(formatCertificateNumber('certificate', 2026, 42)).toBe('HEVACRAZ-NC-2026-000042');
    expect(formatCertificateNumber('id_card', 2026, 1)).toBe('HEVACRAZ-ID-2026-000001');
  });

  it('reads the sequence back, only for the same kind and year', () => {
    expect(parseSequence('HEVACRAZ-NC-2026-000042', 'certificate', 2026)).toBe(42);
    expect(parseSequence('HEVACRAZ-NC-2026-000042', 'id_card', 2026)).toBeNull();
    expect(parseSequence('HEVACRAZ-NC-2025-000042', 'certificate', 2026)).toBeNull();
    expect(parseSequence('HEVACRAZ-NC-2026-12', 'certificate', 2026)).toBeNull();
  });

  it('hands out the next free number and never repeats one', () => {
    expect(nextSequence([], 'certificate', 2026)).toBe(1);
    const issued = ['HEVACRAZ-NC-2026-000001', 'HEVACRAZ-NC-2026-000007', 'HEVACRAZ-ID-2026-000099', 'HEVACRAZ-NC-2025-000500'];
    const next = nextSequence(issued, 'certificate', 2026);
    expect(next).toBe(8);
    expect(issued).not.toContain(formatCertificateNumber('certificate', 2026, next));
    expect(nextSequence(issued, 'id_card', 2026)).toBe(100);
  });

  it('recognises its own numbers and which kind they are', () => {
    expect(isNationalCertificateNumber('hevacraz-nc-2026-000001')).toBe(true);
    expect(isNationalCertificateNumber('HEV-E2E000000000001')).toBe(false);
    expect(kindFromNumber('HEVACRAZ-ID-2026-000001')).toBe('id_card');
    expect(kindFromNumber('HEVACRAZ-NC-2026-000001')).toBe('certificate');
    expect(kindFromNumber('COC-1')).toBeNull();
  });
});

describe('verification link', () => {
  it('is the certificate-mode link with the number and the token', () => {
    expect(verificationPath('HEVACRAZ-NC-2026-000001', 'tok_en-1')).toBe('/verify-technician?mode=certificate&q=HEVACRAZ-NC-2026-000001&token=tok_en-1');
    expect(verificationUrl('https://example.org/', 'HEVACRAZ-NC-2026-000001', 'abc')).toBe('https://example.org/verify-technician?mode=certificate&q=HEVACRAZ-NC-2026-000001&token=abc');
    expect(verifyHomeUrl('https://example.org/')).toBe('https://example.org/verify-technician');
  });
});

describe('dates', () => {
  it('prints a Zimbabwe calendar date in full', () => {
    expect(formatLongDate('2026-12-12')).toBe('12 December 2026');
    // 22:30 UTC on the 11th is already the 12th in Harare
    expect(formatLongDate(new Date('2026-12-11T22:30:00Z'))).toBe('12 December 2026');
    expect(formatLongDate(null)).toBe('Not set');
  });

  it('expires a certificate at the end of the registration expiry day in Harare', () => {
    const expiry = certificateExpiryFor('2027-03-01');
    expect(expiry?.toISOString()).toBe('2027-03-01T21:59:59.999Z');
    expect(certificateExpiryFor('')).toBeNull();
  });
});

describe('public verdict', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  const future = new Date('2027-06-01T21:59:59Z');
  const past = new Date('2026-06-01T21:59:59Z');
  const goodHolder = { status: 'active', expiryDate: '2027-06-01' };
  const base = { kind: 'certificate' as const, expiresAt: future };

  it('is valid for a current, in-date certificate held by an active technician', () => {
    expect(nationalCertificateStatus(base, now)).toBe('valid');
    expect(nationalCertificateVerdict(base, goodHolder, now)).toMatchObject({ verified: true, label: 'Verified' });
  });

  it('is expired once past its date', () => {
    expect(nationalCertificateVerdict({ ...base, expiresAt: past }, goodHolder, now)).toMatchObject({ verified: false, label: 'Expired' });
  });

  it('is revoked, with the reason, even if it was also replaced', () => {
    const verdict = nationalCertificateVerdict({ ...base, revokedAt: new Date('2026-12-01T08:00:00Z'), revokedReason: 'Issued in error', supersededAt: new Date() }, goodHolder, now);
    expect(verdict).toMatchObject({ verified: false, label: 'Revoked' });
    expect(verdict.summary).toContain('Issued in error');
    expect(verdict.summary).toContain('1 December 2026');
  });

  it('says a replaced one was replaced by a newer certificate', () => {
    const verdict = nationalCertificateVerdict({ ...base, supersededAt: new Date('2026-12-02T08:00:00Z') }, goodHolder, now);
    expect(verdict).toMatchObject({ verified: false, label: 'Replaced' });
    expect(verdict.summary).toContain('Replaced by a newer certificate');
  });

  it('is not valid when the holder is suspended, even if the certificate is in date', () => {
    const verdict = nationalCertificateVerdict(base, { status: 'suspended', expiryDate: '2027-06-01' }, now);
    expect(verdict.verified).toBe(false);
    expect(verdict.label).toBe('Holder suspended');
  });

  it('is not valid when the holder registration has lapsed', () => {
    expect(nationalCertificateVerdict(base, { status: 'active', expiryDate: '2026-11-01' }, now).verified).toBe(false);
  });

  it('names an ID card as an ID card', () => {
    expect(nationalCertificateVerdict({ ...base, kind: 'id_card', supersededAt: now }, goodHolder, now).summary).toContain('ID card');
  });
});
