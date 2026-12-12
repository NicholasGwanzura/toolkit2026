import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicians } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { sendCertificateEmail } from '@/lib/server/email';
import { certificateBlockedReason } from '@/lib/certificate-eligibility';
import { formatLongDate, nationalCertificateStatus, verificationUrl } from '@/lib/national-certificate';
import { ISSUER_ROLES } from '@/lib/server/national-certificate-access';
import { getCurrentAndHistory } from '@/lib/server/national-certificates';
import { renderCertificatePdf } from '@/lib/server/national-certificate-pdf';
import { SITE_URL } from '@/lib/site-url';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Emails the technician's CURRENT stored national certificate. Nothing about the document comes from
// the request: the PDF is drawn here from the stored record. The caller may name the certificate
// number they are looking at, and it must be this technician's current one.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole(req, ISSUER_ROLES);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const [row] = await db.select().from(technicians).where(eq(technicians.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const blocked = certificateBlockedReason(row);
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
  if (!row.email) return NextResponse.json({ error: 'This technician has no email on file' }, { status: 400 });

  const body = await req.json().catch(() => ({})) as { certificateNumber?: unknown };
  const { current } = await getCurrentAndHistory(id, 'certificate');
  if (!current) return NextResponse.json({ error: 'Issue a certificate first. None has been issued to this technician.' }, { status: 409 });
  if (body.certificateNumber !== undefined && body.certificateNumber !== current.certificateNumber) {
    return NextResponse.json({ error: 'That certificate number is not this technician’s current certificate.' }, { status: 409 });
  }
  const status = nationalCertificateStatus(current);
  if (status !== 'valid') {
    return NextResponse.json({ error: `The current certificate is ${status}. Issue a new one first.` }, { status: 409 });
  }

  const pdf = await renderCertificatePdf(current, SITE_URL);
  const result = await sendCertificateEmail({
    email: row.email,
    name: row.name,
    certificateNumber: current.certificateNumber,
    pdfBase64: pdf.toString('base64'),
    fileName: `${current.certificateNumber}.pdf`,
    validUntil: formatLongDate(current.expiresAt),
    verifyUrl: verificationUrl(SITE_URL, current.certificateNumber, current.verificationToken),
    log: { type: 'certificate_sent', entityType: 'technician', entityId: row.id, label: row.name },
  });

  if (!result.sent) return NextResponse.json({ error: 'Failed to send certificate email' }, { status: 502 });
  return NextResponse.json({ sent: true, certificateNumber: current.certificateNumber });
}
