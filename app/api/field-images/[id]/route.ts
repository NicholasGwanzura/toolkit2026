import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/db/client';
import { fieldImageRecords } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { removeStoredImage } from '@/lib/server/field-image-storage';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Deletes one field image and its stored object. Only the owner or an administrator may. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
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

  // Object first: if it fails the row stays, so the delete can be retried and nothing is orphaned.
  try {
    await removeStoredImage(row.objectKey);
  } catch (err) {
    console.error('Could not delete the field image object:', err);
    return NextResponse.json({ error: 'Could not delete the stored image. Try again.' }, { status: 502 });
  }
  await db.delete(fieldImageRecords).where(eq(fieldImageRecords.id, id));
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
}
