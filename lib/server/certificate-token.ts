import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** A 256-bit random verification secret, URL safe (43 characters). */
export function generateCertificateToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashCertificateToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Constant-time comparison of a presented token with the stored one. */
export function certificateTokensMatch(presented: string | null | undefined, stored: string | null | undefined): boolean {
  if (!presented || !stored) return false;
  return timingSafeEqual(createHash('sha256').update(presented).digest(), createHash('sha256').update(stored).digest());
}
