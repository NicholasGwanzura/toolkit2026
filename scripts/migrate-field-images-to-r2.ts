/**
 * Moves field images stored as base64 in Postgres to Cloudflare R2.
 *
 * Run (no npm script needed; needs DATABASE_URL and the R2_* variables in the environment):
 *   npx tsx scripts/migrate-field-images-to-r2.ts            # dry run, writes nothing
 *   npx tsx scripts/migrate-field-images-to-r2.ts --apply    # upload, set object_key, null the base64
 *
 * Covers field_image_records (image_data_url) and installations (images -> image_keys).
 * Idempotent: only rows that still hold base64 are touched, and each row is updated only after its
 * upload succeeded, so an interrupted run can simply be started again.
 */
import { config } from 'dotenv';
import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { fieldImageRecords, installations } from '@/db/schema/index';
import { buildImageKey, parseImageDataUrl } from '@/lib/server/field-image-storage';
import { isR2Configured, putObject, deleteMaterial } from '@/lib/server/r2';

config({ path: '.env.local' }); // db client and R2 helper read env lazily, so this is early enough
const BATCH = 50;
const apply = process.argv.includes('--apply');

async function upload(prefix: 'field-images' | 'installation-images', userId: string, dataUrl: string): Promise<string | null> {
  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) return null;
  const key = buildImageKey(prefix, userId, parsed.extension);
  if (apply) await putObject(key, parsed.bytes, parsed.contentType);
  return key;
}

async function migrateFieldImages() {
  const counts = { migrated: 0, skipped: 0, failed: 0 };
  // Rows already migrated have image_data_url NULL, so they drop out of this query by themselves.
  let afterId: string | null = null;
  for (;;) {
    const rows: { id: string; technicianId: string; imageDataUrl: string | null }[] = await db
      .select({ id: fieldImageRecords.id, technicianId: fieldImageRecords.technicianId, imageDataUrl: fieldImageRecords.imageDataUrl })
      .from(fieldImageRecords)
      .where(and(isNotNull(fieldImageRecords.imageDataUrl), isNull(fieldImageRecords.objectKey), afterId ? sql`${fieldImageRecords.id} > ${afterId}` : undefined))
      .orderBy(fieldImageRecords.id)
      .limit(BATCH);
    if (rows.length === 0) break;
    for (const row of rows) {
      afterId = row.id;
      try {
        const key = row.imageDataUrl ? await upload('field-images', row.technicianId, row.imageDataUrl) : null;
        if (!key) { counts.skipped++; continue; }
        if (apply) {
          try {
            await db.update(fieldImageRecords).set({ objectKey: key, imageDataUrl: null }).where(and(eq(fieldImageRecords.id, row.id), isNull(fieldImageRecords.objectKey)));
          } catch (err) {
            await deleteMaterial(key).catch(() => undefined);
            throw err;
          }
        }
        counts.migrated++;
      } catch (err) {
        counts.failed++;
        console.error(`field_image_records ${row.id}:`, err instanceof Error ? err.message : err);
      }
    }
  }
  return counts;
}

async function migrateInstallations() {
  const counts = { migrated: 0, skipped: 0, failed: 0 };
  let afterId: string | null = null;
  for (;;) {
    const rows: { id: string; technicianId: string; images: string[]; imageKeys: string[] }[] = await db
      .select({ id: installations.id, technicianId: installations.technicianId, images: installations.images, imageKeys: installations.imageKeys })
      .from(installations)
      .where(and(sql`jsonb_array_length(${installations.images}) > 0`, afterId ? sql`${installations.id} > ${afterId}` : undefined))
      .orderBy(installations.id)
      .limit(BATCH);
    if (rows.length === 0) break;
    for (const row of rows) {
      afterId = row.id;
      const uploaded: string[] = [];
      try {
        for (const image of row.images) {
          const key = await upload('installation-images', row.technicianId, image);
          if (!key) throw new Error('unsupported image data URL');
          uploaded.push(key);
        }
        if (apply) {
          await db.update(installations).set({ imageKeys: [...row.imageKeys, ...uploaded], images: [] }).where(eq(installations.id, row.id));
        }
        counts.migrated++;
      } catch (err) {
        if (apply) await Promise.all(uploaded.map((key) => deleteMaterial(key).catch(() => undefined)));
        counts.failed++;
        console.error(`installations ${row.id}:`, err instanceof Error ? err.message : err);
      }
    }
  }
  return counts;
}

async function main() {
  if (apply && !isR2Configured()) throw new Error('R2_* environment variables are not set; refusing to --apply.');
  console.log(apply ? 'APPLY mode: writing to R2 and Postgres.' : 'DRY RUN: nothing is written. Pass --apply to migrate.');
  const fieldImages = await migrateFieldImages();
  console.log('field_image_records:', fieldImages);
  const installs = await migrateInstallations();
  console.log('installations (rows):', installs);
  if (fieldImages.failed + installs.failed > 0) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exitCode = 1; }).finally(() => process.exit());
