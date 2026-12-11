import { matchesDeclaredType, SIGNATURE_BYTES_NEEDED } from '@/lib/server/file-signatures';

/** Most field images one user may keep stored (each is a base64 data URL of up to ~1.2 MB in Postgres). */
export const MAX_FIELD_IMAGES_PER_USER = 200;

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

/** True when the data URL's decoded leading bytes match the image type it declares. */
export function fieldImageMatchesDeclaredType(dataUrl: string): boolean {
  const match = DATA_URL.exec(dataUrl);
  if (!match) return false;
  // 16 bytes need 24 base64 characters; slice on a 4-char boundary so decoding is exact.
  const head = Buffer.from(match[2].slice(0, 24), 'base64');
  return head.length >= Math.min(SIGNATURE_BYTES_NEEDED, 12) && matchesDeclaredType(new Uint8Array(head), match[1]);
}
