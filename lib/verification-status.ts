// What the public verification tools may call "verified". Only an active record that is still in
// date earns it; everything else is named for what is wrong. No server imports.

export type VerdictTone = 'verified' | 'warning' | 'invalid';

export interface Verdict {
  verified: boolean;
  tone: VerdictTone;
  label: string;
  summary: string;
}

type Holder = { status: string; expiryDate: string };

/** A plain date (YYYY-MM-DD) is good until the end of that day in Zimbabwe (UTC+2). */
function expiryTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const time = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T23:59:59+02:00` : value).getTime();
  return Number.isNaN(time) ? null : time;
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

  const expires = expiryTime(expiryDate);
  if (expires === null) return fail('Not verified', 'This registration has no expiry date on record, so it cannot be confirmed.', 'warning');
  if (expires < now.getTime()) return fail('Expired', 'This registration has expired.');
  return { verified: true, tone: 'verified', label: 'Verified', summary: 'Registered and active.' };
}

/** A certificate is verified only if it is valid, in date, and its holder (when known) is in good standing. */
export function certificateVerdict(
  certificate: { status: string; expiryDate: string },
  holder?: Holder | null,
  now: Date = new Date(),
): Verdict {
  if (certificate.status === 'revoked') return fail('Revoked', 'This certificate has been revoked.');
  if (certificate.status === 'pending') return fail('Pending', 'This certificate has not been issued yet.', 'warning');
  const expires = expiryTime(certificate.expiryDate);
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

export function matchTechnicians<T extends { name: string; registrationNumber: string }>(
  query: string,
  mode: 'registration' | 'name',
  technicians: T[],
): T[] {
  const wanted = query.trim().toUpperCase();
  if (!wanted) return [];
  return technicians.filter((t) =>
    mode === 'registration' ? t.registrationNumber.toUpperCase() === wanted : t.name.toUpperCase().includes(wanted),
  );
}

/** Field errors for the public Certificate of Conformity lookup. */
export function cocLookupErrors(certificateNumber: string, token: string): { number?: string; token?: string } {
  return {
    ...(certificateNumber.trim() ? {} : { number: 'Enter the certificate number.' }),
    ...(token.trim() ? {} : { token: 'Enter the verification token. It is in the link printed on the certificate, after "token=".' }),
  };
}
