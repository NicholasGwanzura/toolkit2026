import { cocRequests } from '@/db/schema/index';
import { createImageViewUrl } from '@/lib/server/r2';
import { toCocRequest } from '@/lib/server/request-serializers';
import type { CocRequest } from '@/types/index';

type CocRow = typeof cocRequests.$inferSelect;

const isStoredKey = (value: string) => !value.startsWith('data:') && !value.startsWith('http');

/** Number of photos on a CoC row, counting both R2 keys and photos kept in Postgres. */
export const evidenceCount = (row: Pick<CocRow, 'evidenceImages'>) => (row.evidenceImages ?? []).length;

/** A CoC request with its R2 photos turned into short-lived signed URLs. */
export async function withEvidenceUrls(row: CocRow): Promise<CocRequest> {
  const base = toCocRequest(row);
  const keys = (row.evidenceImages ?? []).filter(isStoredKey);
  if (keys.length === 0) return base;
  const signed = await Promise.all(keys.map((key) => createImageViewUrl(key).catch(() => '')));
  return { ...base, evidenceImages: [...signed.filter(Boolean), ...(base.evidenceImages ?? [])] };
}
