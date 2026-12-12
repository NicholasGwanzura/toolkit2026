// Decides whether refrigerant may be sold to a technician. Pure, so the rule can be tested.

import type { VerificationResult } from '@/lib/platformStore';

/**
 * Only an active, unexpired registration passes. Anything else is refused.
 * The stored results are a database enum, so "pending" and "inactive" are recorded as `revoked`
 * (not authorised); the screen uses the technician's own status to explain which it was.
 */
export function verificationOutcome(
  tech: { status: string; expiryDate: string } | undefined,
  now: Date = new Date(),
): VerificationResult {
  if (!tech) return 'not_found';
  if (tech.status === 'suspended') return 'revoked';
  const expiry = new Date(tech.expiryDate).getTime();
  // A date that cannot be read is treated as expired rather than as valid for ever.
  if (!(expiry >= now.getTime())) return 'expired';
  return tech.status === 'active' ? 'valid' : 'revoked';
}

export function refusalReason(result: VerificationResult, status?: string): string {
  if (result === 'not_found') return 'Technician not found.';
  if (result === 'expired') return 'Registration has expired.';
  if (status === 'pending') return 'Registration is still pending approval.';
  if (status === 'inactive') return 'Registration is inactive.';
  if (status === 'suspended') return 'Registration is suspended.';
  return 'Registration is not active.';
}
