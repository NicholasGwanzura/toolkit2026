// What the public verification tools may call "verified". Only an active record that is still in
// date earns it; everything else is named for what is wrong. No server imports.

import { nameMatchesQuery, normaliseRegistrationNumber } from '@/lib/registration-number';

export type VerdictTone = 'verified' | 'warning' | 'invalid';

export interface Verdict {
  verified: boolean;
  tone: VerdictTone;
  label: string;
  summary: string;
}

/** What the public technician lookup returns for each person. Nothing else is ever sent. */
export interface PublicTechnicianRecord {
  id: string;
  name: string;
  registrationNumber: string;
  province: string;
  /** Only set by the directory listing. */
  district?: string;
  /** Only set by the directory listing: short-lived presigned image URL, or null. Never the storage key. */
  photoUrl?: string | null;
  status: 'active' | 'inactive' | 'suspended' | 'pending';
  expiryDate: string;
  /** Licence classes and certification types held. No certificate numbers. */
  licenceClasses: string[];
  /** Sectors (domestic, commercial, industrial) the technician has recorded installations in. Names only. */
  sectors: string[];
  /** RAC sub-sector as recorded (the technician's specialisation). Empty when none. */
  subSector: string;
  /** What the technician does: installation, servicing or both. "Not recorded" when unset. */
  service: string;
}

type Holder = { status: string; expiryDate: string };

const HARARE_OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The calendar date (YYYY-MM-DD) of a date or timestamp in Zimbabwe (Africa/Harare, UTC+2, no daylight saving). */
export function harareDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return value.trim();
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return null;
  return new Date(time + HARARE_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * THE expiry rule. Whatever is compared, a record is good until the end of its expiry date in
 * Zimbabwe (23:59:59.999 at +02:00). No expiry date, or one that cannot be read, returns null,
 * and callers must treat that as "not verified".
 */
export function expiryEndTime(value: string | Date | null | undefined): number | null {
  const date = harareDate(value);
  if (!date) return null;
  const time = new Date(`${date}T23:59:59.999+02:00`).getTime();
  return Number.isNaN(time) ? null : time;
}

export type ExpiryState = 'in_date' | 'expired' | 'none';

export function expiryState(value: string | Date | null | undefined, now: Date = new Date()): ExpiryState {
  const end = expiryEndTime(value);
  if (end === null) return 'none';
  return end < now.getTime() ? 'expired' : 'in_date';
}

/** Whole days from today (Harare) to the expiry date. 0 = expires today, negative = already expired. */
export function daysUntilExpiry(value: string | Date | null | undefined, now: Date = new Date()): number | null {
  const date = harareDate(value);
  const today = harareDate(now);
  if (!date || !today) return null;
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
}

/** "Expires in 12 days", "Expires today", "Expired 3 days ago". */
export function describeExpiry(value: string | Date | null | undefined, now: Date = new Date()): string | null {
  const days = daysUntilExpiry(value, now);
  if (days === null) return null;
  if (days === 0) return 'Expires today';
  if (days > 0) return `Expires in ${days} ${days === 1 ? 'day' : 'days'}`;
  return `Expired ${-days} ${days === -1 ? 'day' : 'days'} ago`;
}

const fail = (label: string, summary: string, tone: VerdictTone = 'invalid'): Verdict => ({
  verified: false,
  tone,
  label,
  summary,
});

export function technicianVerdict({ status, expiryDate }: Holder, now: Date = new Date()): Verdict {
  if (status === 'suspended') return fail('Suspended', 'This registration is suspended. Do not treat this person as a verified technician.');
  if (status === 'inactive') return fail('Inactive', 'This registration is not active.');
  if (status === 'pending') return fail('Pending', 'This registration has not been approved yet.', 'warning');
  if (status !== 'active') return fail('Not verified', 'This registration is not active.');

  const expires = expiryEndTime(expiryDate);
  if (expires === null) return fail('Not verified', 'This registration has no expiry date on record, so it cannot be confirmed.', 'warning');
  if (expires < now.getTime()) return fail('Expired', 'This registration has expired.');
  return { verified: true, tone: 'verified', label: 'Verified', summary: 'Registered and active.' };
}

/** A certificate is verified only if it is valid, in date, and its holder (when known) is in good standing. */
export function certificateVerdict(
  certificate: { status: string; expiryDate: string; revokedAt?: string; revokedReason?: string },
  holder?: Holder | null,
  now: Date = new Date(),
): Verdict {
  if (certificate.status === 'revoked') {
    const on = harareDate(certificate.revokedAt);
    return fail('Revoked', `This certificate has been revoked${on ? ` (${on})` : ''}${certificate.revokedReason ? `. Reason: ${certificate.revokedReason}` : '.'} Do not rely on it.`);
  }
  if (certificate.status === 'superseded') return fail('Replaced', 'Replaced by a newer certificate. Ask the holder for the current one.');
  if (certificate.status === 'pending') return fail('Pending', 'This certificate has not been issued yet.', 'warning');
  const expires = expiryEndTime(certificate.expiryDate);
  if (certificate.status === 'expired' || (expires !== null && expires < now.getTime())) {
    return fail('Expired', 'This certificate has expired.');
  }
  if (certificate.status !== 'valid' || expires === null) return fail('Not verified', 'This certificate cannot be confirmed.', 'warning');
  if (holder) {
    const standing = technicianVerdict(holder, now);
    if (!standing.verified) {
      return fail(`Holder ${standing.label.toLowerCase()}`, `The certificate is in date, but the holder's registry record is not in good standing. ${standing.summary}`, standing.tone);
    }
  }
  return { verified: true, tone: 'verified', label: 'Verified', summary: 'This certificate is valid and in date.' };
}

/**
 * Client-side filter of what the public API returned. Registration mode is an exact match on the
 * normalised number; name mode matches the start of the name or of any word in it. The server applies
 * the same rules, so both sides agree.
 */
export function matchTechnicians<T extends { name: string; registrationNumber: string }>(
  query: string,
  mode: 'registration' | 'name',
  technicians: T[],
): T[] {
  if (mode === 'registration') {
    const wanted = normaliseRegistrationNumber(query);
    if (!wanted) return [];
    return technicians.filter((t) => normaliseRegistrationNumber(t.registrationNumber) === wanted);
  }
  return technicians.filter((t) => nameMatchesQuery(t.name, query));
}

export interface CocHolderStanding { status: string; expiryDate: string }

/**
 * A Certificate of Conformity records that an installation was approved at the time of review. If the
 * technician who issued it is no longer in good standing, that is shown as a warning, never plain green.
 */
export function cocVerdict(
  certificate: { status: string },
  holder?: CocHolderStanding | null,
  now: Date = new Date(),
): Verdict {
  if (certificate.status === 'revoked') return fail('Revoked', 'This certificate of conformity has been revoked. Do not rely on it.');
  if (certificate.status !== 'approved') return fail('Not verified', 'This certificate of conformity has not been approved.', 'warning');
  if (holder) {
    const standing = technicianVerdict(holder, now);
    if (!standing.verified) {
      return fail(
        'Approved at Time of Issue',
        `Approved at the time of review, but the technician who issued it is currently not in good standing (${standing.label.toLowerCase()}). Check the technician in the registry before relying on this certificate.`,
        'warning',
      );
    }
  }
  return { verified: true, tone: 'verified', label: 'Approved', summary: 'This certificate was approved at the time of review, and the technician who issued it is in good standing.' };
}

/** Field errors for the public Certificate of Conformity lookup. */
export function cocLookupErrors(certificateNumber: string, token: string): { number?: string; token?: string } {
  return {
    ...(certificateNumber.trim() ? {} : { number: 'Enter the certificate number.' }),
    ...(token.trim() ? {} : { token: 'Enter the verification token. It is in the link printed on the certificate, after "token=".' }),
  };
}
