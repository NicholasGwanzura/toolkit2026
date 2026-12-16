import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/db/client';
import { fieldImageRecords } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { parseImageDataUrl, resolveImageSrc } from '@/lib/server/field-image-storage';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The bytes of one field image from this origin, so the browser can draw it into a PDF
 * whether it lives in R2 or in Postgres. Only the owner or an administrator may read it.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['technician', 'contractor', 'org_admin']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Invalid field image id' }, { status: 400 });
  const [row] = await db.select().from(fieldImageRecords).where(eq(fieldImageRecords.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Field image not found' }, { status: 404 });
  if (session.role !== 'org_admin' && row.technicianId !== session.id) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (!row.objectKey) {
    const parsed = parseImageDataUrl(row.imageDataUrl ?? '');
    if (!parsed) return NextResponse.json({ error: 'Field image has no stored data' }, { status: 404 });
    return new Response(new Uint8Array(parsed.bytes), { headers: { ...headers, 'Content-Type': parsed.contentType } });
  }

  try {
    const upstream = await fetch(await resolveImageSrc(row));
    if (!upstream.ok) throw new Error(`R2 returned ${upstream.status}`);
    const contentType = upstream.headers.get('content-type') ?? 'image/jpeg';
    if (!/^image\/(jpeg|png|webp)$/.test(contentType)) throw new Error(`Unexpected content type ${contentType}`);
    return new Response(await upstream.arrayBuffer(), { headers: { ...headers, 'Content-Type': contentType } });
  } catch (err) {
    console.error('[GET /api/field-images/[id]/image]', err);
    return NextResponse.json({ error: 'Could not load the stored image. Try again.' }, { status: 502 });
  }
}
