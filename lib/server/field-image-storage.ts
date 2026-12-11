import { randomUUID } from 'node:crypto';
import { createImageViewUrl, deleteMaterial, isR2Configured, putObject } from '@/lib/server/r2';

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export interface ParsedImage { contentType: string; extension: string; bytes: Buffer }

/** Splits a validated image data URL into its type and decoded bytes; null if it is not one. */
export function parseImageDataUrl(dataUrl: string): ParsedImage | null {
  const match = DATA_URL.exec(dataUrl);
  if (!match) return null;
  return { contentType: match[1], extension: EXTENSIONS[match[1]], bytes: Buffer.from(match[2], 'base64') };
}

/** Key for an image owned by one user, e.g. field-images/<userId>/<uuid>.jpg. */
export function buildImageKey(prefix: 'field-images' | 'installation-images', userId: string, extension: string): string {
  return `${prefix}/${userId}/${randomUUID()}.${extension}`;
}

export type StoredImage = { objectKey: string; imageDataUrl: null } | { objectKey: null; imageDataUrl: string };

/** R2 when configured (key stored, no base64); otherwise the data URL stays in Postgres as before. */
export async function storeImage(prefix: 'field-images' | 'installation-images', userId: string, dataUrl: string): Promise<StoredImage> {
  if (!isR2Configured()) return { objectKey: null, imageDataUrl: dataUrl };
  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) throw new Error('Not a supported image data URL');
  const objectKey = buildImageKey(prefix, userId, parsed.extension);
  await putObject(objectKey, parsed.bytes, parsed.contentType);
  return { objectKey, imageDataUrl: null };
}

/** What the client displays: a short-lived signed URL for R2 rows, the data URL for legacy rows. */
export async function resolveImageSrc(row: { objectKey: string | null; imageDataUrl: string | null }): Promise<string> {
  if (row.objectKey) return createImageViewUrl(row.objectKey);
  return row.imageDataUrl ?? '';
}

/** Best effort: a missing object must not block deleting the row that pointed at it. */
export async function removeStoredImage(objectKey: string | null): Promise<void> {
  if (!objectKey) return;
  await deleteMaterial(objectKey);
}
