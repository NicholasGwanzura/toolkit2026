// Pure rules for the National Certificate of Competency and the technician ID card: numbering, the
// verification link, dates, and what the public check says. No server or browser imports, so the
// server routes, the PDF renderer, the verify page and the tests all agree.

import { expiryEndTime, expiryState, harareDate, technicianVerdict, type Verdict } from '@/lib/verification-status';

export type NationalCertificateKind = 'certificate' | 'id_card';
export const NATIONAL_CERTIFICATE_KINDS: NationalCertificateKind[] = ['certificate', 'id_card'];

export const KIND_LABEL: Record<NationalCertificateKind, string> = {
  certificate: 'National Certificate of Competency',
  id_card: 'Technician ID Card',
};

const KIND_CODE: Record<NationalCertificateKind, string> = { certificate: 'NC', id_card: 'ID' };

export const SEQUENCE_DIGITS = 6;

export function isKind(value: unknown): value is NationalCertificateKind {
  return value === 'certificate' || value === 'id_card';
}

/** "HEVACRAZ-NC-2026-" : the part every number of one kind and year starts with. */
export function numberPrefix(kind: NationalCertificateKind, year: number): string {
  return `HEVACRAZ-${KIND_CODE[kind]}-${year}-`;
}

/** HEVACRAZ-NC-2026-000042 (certificate) or HEVACRAZ-ID-2026-000042 (ID card serial). */
export function formatCertificateNumber(kind: NationalCertificateKind, year: number, sequence: number): string {
  return `${numberPrefix(kind, year)}${String(sequence).padStart(SEQUENCE_DIGITS, '0')}`;
}

/** The sequence part of a number of this kind and year, or null if it is some other number. */
export function parseSequence(number: string, kind: NationalCertificateKind, year: number): number | null {
  const prefix = numberPrefix(kind, year);
  if (!number.startsWith(prefix)) return null;
  const rest = number.slice(prefix.length);
  return /^\d{6,}$/.test(rest) ? Number(rest) : null;
}

/** The next free sequence for this kind and year, given the numbers already issued. */
export function nextSequence(existing: readonly string[], kind: NationalCertificateKind, year: number): number {
  let highest = 0;
  for (const number of existing) {
    const sequence = parseSequence(number, kind, year);
    if (sequence !== null && sequence > highest) highest = sequence;
  }
  return highest + 1;
}

/** True when a number looks like one of ours, so the public lookup knows which table to read. */
export function isNationalCertificateNumber(value: string): boolean {
  return /^HEVACRAZ-(NC|ID)-\d{4}-\d{6,}$/i.test(value.trim());
}

export function kindFromNumber(number: string): NationalCertificateKind | null {
  const match = /^HEVACRAZ-(NC|ID)-/i.exec(number.trim());
  if (!match) return null;
  return match[1].toUpperCase() === 'NC' ? 'certificate' : 'id_card';
}

/** The link the QR code carries. */
export function verificationPath(number: string, token: string): string {
  return `/verify-technician?mode=certificate&q=${encodeURIComponent(number)}&token=${encodeURIComponent(token)}`;
}

export function verificationUrl(origin: string, number: string, token: string): string {
  return `${origin.replace(/\/+$/, '')}${verificationPath(number, token)}`;
}

/** Short address printed in footers, never the long link. */
export function verifyHomeUrl(origin: string): string {
  return `${origin.replace(/\/+$/, '')}/verify-technician`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "12 December 2026" as a Zimbabwe calendar date. */
export function formatLongDate(value: string | Date | null | undefined): string {
  const date = harareDate(value);
  if (!date) return 'Not set';
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** The registration expiry date, as the instant a certificate issued today stops being valid. */
export function certificateExpiryFor(registrationExpiry: string | null | undefined): Date | null {
  const end = expiryEndTime(registrationExpiry);
  return end === null ? null : new Date(end);
}

export interface StoredNationalCertificate {
  kind: NationalCertificateKind;
  certificateNumber: string;
  issuedAt: string | Date;
  expiresAt: string | Date;
  revokedAt?: string | Date | null;
  revokedReason?: string | null;
  supersededAt?: string | Date | null;
}

export type NationalCertificateStatus = 'valid' | 'expired' | 'revoked' | 'superseded';

/** Revoked outranks replaced, which outranks expired. */
export function nationalCertificateStatus(record: Pick<StoredNationalCertificate, 'expiresAt' | 'revokedAt' | 'supersededAt'>, now: Date = new Date()): NationalCertificateStatus {
  if (record.revokedAt) return 'revoked';
  if (record.supersededAt) return 'superseded';
  return expiryState(record.expiresAt, now) === 'expired' ? 'expired' : 'valid';
}

/**
 * What the public check says. A document is only verified if it is the current one, not revoked,
 * in date, and its holder is still active and in date.
 */
export function nationalCertificateVerdict(
  record: Pick<StoredNationalCertificate, 'kind' | 'expiresAt' | 'revokedAt' | 'revokedReason' | 'supersededAt'>,
  holder: { status: string; expiryDate: string } | null | undefined,
  now: Date = new Date(),
): Verdict {
  const noun = record.kind === 'id_card' ? 'ID card' : 'certificate';
  const status = nationalCertificateStatus(record, now);
  if (status === 'revoked') {
    const on = harareDate(record.revokedAt);
    return {
      verified: false,
      tone: 'invalid',
      label: 'Revoked',
      summary: `This ${noun} has been revoked${on ? ` (${formatLongDate(on)})` : ''}${record.revokedReason ? `. Reason: ${record.revokedReason}` : '.'} Do not rely on it.`,
    };
  }
  if (status === 'superseded') {
    return { verified: false, tone: 'invalid', label: 'Replaced', summary: `Replaced by a newer ${noun}. Ask the holder for the current one.` };
  }
  if (status === 'expired') {
    return { verified: false, tone: 'invalid', label: 'Expired', summary: `This ${noun} has expired.` };
  }
  if (holder) {
    const standing = technicianVerdict(holder, now);
    if (!standing.verified) {
      return {
        verified: false,
        tone: standing.tone,
        label: `Holder ${standing.label.toLowerCase()}`,
        summary: `The ${noun} is in date, but the holder's registration is not in good standing. ${standing.summary}`,
      };
    }
  }
  return { verified: true, tone: 'verified', label: 'Verified', summary: `This ${noun} is current and in date, and its holder is registered and active.` };
}

// Printed on the documents. Names are deliberately not invented: set the holders of these offices
// here when they are confirmed and every new PDF picks them up.
export const SIGNATORIES: Array<{ name: string; title: string; organisation: string }> = [
  { name: '', title: 'Registrar', organisation: 'HEVACRAZ' },
  { name: '', title: 'Representative', organisation: 'National Ozone Unit' },
];

export const LEGAL_BASIS =
  'Issued under the Environmental Management (Prohibition and Control of Ozone Depleting Substances, Greenhouse Gases, Ozone Depleting Substances and Greenhouse Gases Dependent Equipment) Regulations, 2023 (SI 49 of 2023), regulation 11(1).';

export const VOID_NOTICE = 'Void if the registration lapses, is suspended or is revoked.';

export const ISSUER_CONTACT = { email: 'info@hevacraz.co.zw', phone: '+263 772 630 517' };
