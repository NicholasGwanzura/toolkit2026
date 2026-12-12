import { describe, expect, it } from 'vitest';
import { certificateTokensMatch, generateCertificateToken, hashCertificateToken } from './certificate-token';

describe('certificate tokens', () => {
  it('are 256 bits of URL-safe randomness and never repeat', () => {
    const a = generateCertificateToken();
    const b = generateCertificateToken();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('hash to a stable SHA-256 hex digest', () => {
    expect(hashCertificateToken('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('match only the exact token', () => {
    const token = generateCertificateToken();
    expect(certificateTokensMatch(token, token)).toBe(true);
    expect(certificateTokensMatch(`${token}x`, token)).toBe(false);
    expect(certificateTokensMatch(token.slice(0, -1), token)).toBe(false);
    expect(certificateTokensMatch('', token)).toBe(false);
    expect(certificateTokensMatch(null, token)).toBe(false);
    expect(certificateTokensMatch(token, undefined)).toBe(false);
  });
});
