import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { revokeNationalCertificate, serializeNationalCertificate } from '@/lib/server/national-certificates';

const MAX_REASON_LENGTH = 500;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Withdraws a certificate or ID card. The public check then shows REVOKED with the date and reason.
// Revoking twice is harmless: the first revocation is kept.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }
  const body = await req.json().catch(() => null) as { reason?: unknown } | null;
  const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
  if (!reason) return NextResponse.json({ error: 'Give a reason for revoking this document.' }, { status: 400 });
  if (reason.length > MAX_REASON_LENGTH) {
    return NextResponse.json({ error: `The reason must be ${MAX_REASON_LENGTH} characters or fewer.` }, { status: 400 });
  }
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const result = await revokeNationalCertificate({ id, reason, revokedBy: session.name, revokedByRole: session.role });
  if (!result) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(serializeNationalCertificate(result.row));
}
