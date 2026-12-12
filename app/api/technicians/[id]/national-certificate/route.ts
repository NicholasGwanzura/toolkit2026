import { NextResponse } from 'next/server';
import { certificateBlockedReason } from '@/lib/certificate-eligibility';
import { isKind } from '@/lib/national-certificate';
import { requireRole } from '@/lib/server/auth';
import { ISSUER_ROLES, authoriseViewer } from '@/lib/server/national-certificate-access';
import {
  IssueBlockedError,
  getCurrentAndHistory,
  issueNationalCertificate,
  serializeNationalCertificate,
} from '@/lib/server/national-certificates';

// The current National Certificate and ID card of a technician, with what came before them.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await authoriseViewer(req, id);
  if (access instanceof Response) return access;

  const [certificate, idCard] = await Promise.all([
    getCurrentAndHistory(id, 'certificate'),
    getCurrentAndHistory(id, 'id_card'),
  ]);
  const pack = (value: Awaited<ReturnType<typeof getCurrentAndHistory>>) => ({
    current: value.current ? serializeNationalCertificate(value.current) : null,
    history: value.history.map((row) => serializeNationalCertificate(row)),
  });
  return NextResponse.json({
    certificate: pack(certificate),
    idCard: pack(idCard),
    blockedReason: certificateBlockedReason(access.technician),
  });
}

// Issues a certificate or ID card. If one is current it is replaced (and shown as replaced when checked).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ISSUER_ROLES);
  } catch (e) {
    return e as Response;
  }
  const { id } = await params;
  const body = await req.json().catch(() => null) as { kind?: unknown } | null;
  if (!isKind(body?.kind)) return NextResponse.json({ error: 'kind must be "certificate" or "id_card".' }, { status: 400 });

  try {
    const row = await issueNationalCertificate({ technicianId: id, kind: body.kind, issuedBy: session.name, issuedByRole: session.role });
    return NextResponse.json(serializeNationalCertificate(row), { status: 201 });
  } catch (error) {
    if (error instanceof IssueBlockedError) return NextResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
}
