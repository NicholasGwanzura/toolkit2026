import { NextResponse } from 'next/server';
import { certificateBlockedReason } from '@/lib/certificate-eligibility';
import { KIND_LABEL, isKind, nationalCertificateStatus } from '@/lib/national-certificate';
import { authoriseViewer } from '@/lib/server/national-certificate-access';
import { getCurrentAndHistory } from '@/lib/server/national-certificates';
import { renderNationalCertificatePdf } from '@/lib/server/national-certificate-pdf';
import { createMaterialDownloadUrl } from '@/lib/server/r2';
import { SITE_URL } from '@/lib/site-url';

async function loadPhoto(photoKey: string | null): Promise<Uint8Array | null> {
  if (!photoKey) return null;
  try {
    const response = await fetch(await createMaterialDownloadUrl(photoKey));
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

// The PDF of the CURRENT stored certificate or ID card. Drawn from the stored record, so the number
// and dates never change between downloads. Refused when the holder is not in good standing.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await authoriseViewer(req, id);
  if (access instanceof Response) return access;

  const kind = new URL(req.url).searchParams.get('kind') ?? 'certificate';
  if (!isKind(kind)) return NextResponse.json({ error: 'kind must be "certificate" or "id_card".' }, { status: 400 });

  const blocked = certificateBlockedReason(access.technician);
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  const { current } = await getCurrentAndHistory(id, kind);
  if (!current) return NextResponse.json({ error: `No ${KIND_LABEL[kind]} has been issued yet.` }, { status: 404 });
  const status = nationalCertificateStatus(current);
  if (status !== 'valid') {
    return NextResponse.json({ error: `This ${KIND_LABEL[kind]} is ${status}. Issue a new one to download it.` }, { status: 409 });
  }

  const pdf = await renderNationalCertificatePdf(kind, current, SITE_URL, kind === 'id_card' ? await loadPhoto(access.technician.photoKey) : null);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${current.certificateNumber}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
