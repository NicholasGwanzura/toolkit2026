// Decides whether refrigerant may be sold to a technician. Pure, so the rule can be tested.
// It uses the same verdicts as the public verification portal, so the two never disagree.

import type { VerificationResult } from '@/lib/platformStore';
import { technicianVerdict } from '@/lib/verification-status';

/**
 * Only an active, in-date registration passes. Anything else is refused:
 *  - suspended           -> `revoked` (authorisation withdrawn)
 *  - expired             -> `expired`
 *  - pending, inactive, no expiry date -> `not_verified` (never called revoked)
 * The screen uses the technician's own status to explain which it was.
 */
export function verificationOutcome(
  tech: { status: string; expiryDate: string } | undefined,
  now: Date = new Date(),
): VerificationResult {
  if (!tech) return 'not_found';
  const verdict = technicianVerdict(tech, now);
  if (verdict.verified) return 'valid';
  if (tech.status === 'suspended') return 'revoked';
  if (verdict.label === 'Expired') return 'expired';
  return 'not_verified';
}

export function refusalReason(result: VerificationResult, status?: string): string {
  if (result === 'not_found') return 'Technician not found.';
  if (result === 'expired') return 'Registration has expired.';
  if (status === 'pending') return 'Registration is still pending approval.';
  if (status === 'inactive') return 'Registration is inactive.';
  if (status === 'suspended') return 'Registration is suspended.';
  if (result === 'not_verified') return 'Registration cannot be verified (no expiry date on record).';
  return 'Registration is not active.';
}
