import { count, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db/client';
import { fieldImageRecords } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { isFieldWorkerRole } from '@/lib/field-worker';
import { fieldImageMatchesDeclaredType, MAX_FIELD_IMAGES_PER_USER } from '@/lib/server/field-image';
import { resolveImageSrc, storeImage, removeStoredImage } from '@/lib/server/field-image-storage';
import { recordedTime, validClientRef } from '@/lib/offline-record';

const imageRecordSchema = z.object({
  jobId: z.string().trim().min(1).max(200),
  beforeAfter: z.enum(['before', 'after', 'inspection']),
  annotationsJson: z.array(z.object({
    id: z.string().min(1).max(100),
    x: z.number().finite().min(0).max(100),
    y: z.number().finite().min(0).max(100),
    label: z.string().trim().min(1).max(60),
  })).max(100),
  gpsTag: z.string().trim().max(120).optional(),
  imageDataUrl: z.string().max(1_200_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
  clientRef: z.string().optional(),
  recordedAt: z.string().optional(),
});

type Row = typeof fieldImageRecords.$inferSelect;

// imageDataUrl is a short-lived signed URL for images in R2 and the stored data URL for legacy rows;
// both work as an <img> source.
async function toResponse(row: Row) {
  return {
    id: row.id,
    jobId: row.jobId,
    beforeAfter: row.beforeAfter,
    annotationsJson: row.annotationsJson,
    gpsTag: row.gpsTag ?? undefined,
    imageDataUrl: await resolveImageSrc(row),
    createdAt: row.createdAt.toISOString(),
  };
}

export async function GET(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['technician', 'contractor', 'org_admin']);
  } catch (e) {
    return e as Response;
  }

  const requestedLimit = Number(new URL(req.url).searchParams.get('limit') ?? 5);
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
    return NextResponse.json({ error: 'limit must be a positive integer' }, { status: 400 });
  }
  const limit = Math.min(requestedLimit, 20);
  const rows = await db.select().from(fieldImageRecords)
    .where(isFieldWorkerRole(session.role) ? eq(fieldImageRecords.technicianId, session.id) : undefined)
    .orderBy(desc(fieldImageRecords.createdAt))
    .limit(limit);
  return NextResponse.json(await Promise.all(rows.map(toResponse)), { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['technician', 'contractor', 'org_admin']);
  } catch (e) {
    return e as Response;
  }

  let body: z.infer<typeof imageRecordSchema>;
  try {
    const parsed = imageRecordSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: 'Invalid field image record', details: parsed.error.issues }, { status: 400 });
    body = parsed.data;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!fieldImageMatchesDeclaredType(body.imageDataUrl)) {
    return NextResponse.json({ error: 'The image content does not match its declared type (JPEG, PNG or WebP).' }, { status: 400 });
  }

  // Sent again after a dropped connection: return what was already stored.
  const clientRef = validClientRef(body.clientRef);
  let [row] = clientRef ? await db.select().from(fieldImageRecords).where(eq(fieldImageRecords.clientRef, clientRef)).limit(1) : [];
  if (row && row.technicianId !== session.id) return NextResponse.json({ error: 'That record reference is already in use.' }, { status: 409 });
  const created = !row;
  if (created) {
    const [{ stored }] = await db.select({ stored: count() }).from(fieldImageRecords).where(eq(fieldImageRecords.technicianId, session.id));
    if (stored >= MAX_FIELD_IMAGES_PER_USER) {
      return NextResponse.json({ error: `You have reached the limit of ${MAX_FIELD_IMAGES_PER_USER} stored field images. Delete older images before adding more.` }, { status: 409 });
    }
  }
  const stored = row ? null : await storeImage('field-images', session.id, body.imageDataUrl);
  if (!row && stored) try {
    [row] = await db.insert(fieldImageRecords).values({
      clientRef,
      createdAt: recordedTime(body.recordedAt, new Date()),
      technicianId: session.id,
      jobId: body.jobId,
      beforeAfter: body.beforeAfter,
      annotationsJson: body.annotationsJson,
      gpsTag: body.gpsTag || null,
      imageDataUrl: stored.imageDataUrl,
      objectKey: stored.objectKey,
    }).returning();
  } catch (err) {
    // Do not leave an uploaded object behind a row that was never written.
    await removeStoredImage(stored.objectKey).catch(() => undefined);
    throw err;
  }

  return NextResponse.json(await toResponse(row), { status: created ? 201 : 200, headers: { 'Cache-Control': 'private, no-store' } });
}
