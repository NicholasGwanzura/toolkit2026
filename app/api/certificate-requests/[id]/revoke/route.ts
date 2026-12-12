import { NextResponse } from 'next/server';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db/client';
import { trainerCertificateRequests } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { recordAuditEvent } from '@/lib/server/audit';
import { toTrainerCertificateRequest } from '@/lib/server/request-serializers';

const MAX_REASON_LENGTH = 500;

// Withdraws an issued certificate. The public verification lookup then shows it as revoked, with the
// date and reason. Revoking twice is harmless: the first revocation (date, reason, who) is kept.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const body = await req.json().catch(() => null) as { reason?: unknown } | null;
  const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
  if (!reason) return NextResponse.json({ error: 'Give a reason for revoking this certificate.' }, { status: 400 });
  if (reason.length > MAX_REASON_LENGTH) {
    return NextResponse.json({ error: `The reason must be ${MAX_REASON_LENGTH} characters or fewer.` }, { status: 400 });
  }

  const { id } = await params;
  const [existing] = await db.select().from(trainerCertificateRequests).where(eq(trainerCertificateRequests.id, id)).limit(1);
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (existing.status !== 'issued') {
    return NextResponse.json({ error: 'Only an issued certificate can be revoked.' }, { status: 409 });
  }
  if (existing.revokedAt) return NextResponse.json(toTrainerCertificateRequest(existing));

  const [updated] = await db
    .update(trainerCertificateRequests)
    .set({ revokedAt: new Date(), revokedReason: reason, revokedBy: session.name })
    .where(and(eq(trainerCertificateRequests.id, id), isNull(trainerCertificateRequests.revokedAt)))
    .returning();
  // Someone revoked it between the read and the write: report the stored revocation.
  if (!updated) {
    const [current] = await db.select().from(trainerCertificateRequests).where(eq(trainerCertificateRequests.id, id)).limit(1);
    return NextResponse.json(toTrainerCertificateRequest(current ?? existing));
  }

  await recordAuditEvent({
    entityType: 'certificate_request',
    entityId: id,
    action: 'certificate_revoked',
    previousStatus: 'issued',
    newStatus: 'revoked',
    performedBy: session.name,
    performedByRole: session.role,
    notes: `${existing.certificateNumber ?? ''} ${reason}`.trim(),
  });
  return NextResponse.json(toTrainerCertificateRequest(updated));
}
