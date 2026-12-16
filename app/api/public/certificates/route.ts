import { failedLookupBlocked, publicLookupLimit, recordFailedLookup } from '@/lib/server/rate-limit';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { nationalCertificates, technicians, trainerCertificateRequests } from '@/db/schema/index';
import { KIND_LABEL, isNationalCertificateNumber, nationalCertificateStatus, verificationPath } from '@/lib/national-certificate';
import { certificateTokensMatch } from '@/lib/server/certificate-token';
import type { CertificateRecord } from '@/types/index';
import { storedCertificateExpiry } from '@/lib/certificates';
import { normaliseRegistrationNumber } from '@/lib/registration-number';
import { expiryState } from '@/lib/verification-status';

function toCertificateRecord(row: typeof trainerCertificateRequests.$inferSelect): CertificateRecord | null {
  if (!row.certificateNumber || !row.verificationToken || !row.issuedAt) return null;

  const expiry = storedCertificateExpiry({ issuedAt: row.issuedAt, expiresAt: row.expiresAt });

  return {
    id: row.id,
    technicianId: row.technicianId,
    technicianName: row.technicianName,
    certificateNumber: row.certificateNumber,
    certificateType: row.courseTitle,
    issuingBody: 'HEVACRAZ',
    issueDate: row.issuedAt.toISOString(),
    expiryDate: expiry.toISOString(),
    verificationToken: row.verificationToken,
    verificationUrl: `/verify-technician?mode=certificate&q=${encodeURIComponent(row.certificateNumber)}&token=${row.verificationToken}`,
    // A revoked certificate is reported as revoked, never hidden or shown as valid.
    status: row.revokedAt ? 'revoked' : expiryState(expiry) === 'expired' ? 'expired' : 'valid',
    ...(row.revokedAt ? { revokedAt: row.revokedAt.toISOString(), revokedReason: row.revokedReason ?? undefined } : {}),
  };
}

// Public certificate verification lookup — only ever returns issued certificates.
export async function GET(req: Request) {
  const limited = await publicLookupLimit(req, 'certificates');
  if (limited) return limited;
  const blocked = await failedLookupBlocked(req, 'certificates');
  if (blocked) return blocked;
  const url = new URL(req.url);
  const q = url.searchParams.get('q');
  const token = url.searchParams.get('token') || null;

  if (!q || q.length > 100 || (token !== null && token.length > 200)) {
    return NextResponse.json({ error: 'An exact certificate number is required' }, { status: 400 });
  }
  // Without a token the number alone is checked, and the response never carries the token or a share link.
  const withoutSecrets = <T extends { verificationToken?: string; verificationUrl?: string }>(record: T) => {
    if (token) return record;
    const { verificationToken: _t, verificationUrl: _u, ...rest } = record;
    return rest;
  };

  // National certificates and ID cards have their own numbers (HEVACRAZ-NC-... / HEVACRAZ-ID-...).
  if (isNationalCertificateNumber(q)) {
    const [row] = await db
      .select()
      .from(nationalCertificates)
      .where(eq(nationalCertificates.certificateNumber, normaliseRegistrationNumber(q)))
      .limit(1);
    if (!row || (token && !certificateTokensMatch(token, row.verificationToken))) {
      await recordFailedLookup(req, 'certificates');
      return NextResponse.json([]);
    }
    const [holder] = await db
      .select({ status: technicians.status, expiryDate: technicians.expiryDate })
      .from(technicians)
      .where(eq(technicians.id, row.technicianId))
      .limit(1);
    const record: CertificateRecord & { holder: typeof holder | null } = {
      id: row.id,
      technicianId: row.technicianId,
      technicianName: row.holderName,
      certificateNumber: row.certificateNumber,
      certificateType: KIND_LABEL[row.kind],
      issuingBody: 'HEVACRAZ',
      issueDate: row.issuedAt.toISOString(),
      expiryDate: row.expiresAt.toISOString(),
      verificationToken: row.verificationToken,
      verificationUrl: verificationPath(row.certificateNumber, row.verificationToken),
      status: nationalCertificateStatus(row),
      kind: row.kind,
      registrationNumber: row.registrationNumber,
      licenceClasses: row.licenceClasses,
      ...(row.revokedAt ? { revokedAt: row.revokedAt.toISOString(), revokedReason: row.revokedReason ?? undefined } : {}),
      holder: holder ?? null,
    };
    return NextResponse.json([withoutSecrets(record)]);
  }

  const conditions = [
    eq(trainerCertificateRequests.status, 'issued'),
    eq(trainerCertificateRequests.certificateNumber, normaliseRegistrationNumber(q)),
    ...(token ? [eq(trainerCertificateRequests.verificationToken, token)] : []),
  ];

  const rows = await db
    .select()
    .from(trainerCertificateRequests)
    .where(and(...conditions))
    .limit(1);

  const records = rows.map(toCertificateRecord).filter((r): r is CertificateRecord => r !== null);
  if (records.length === 0) await recordFailedLookup(req, 'certificates');

  // The holder's standing travels with the certificate so a suspended technician is never shown as verified.
  return NextResponse.json(await Promise.all(records.map(async (record) => {
    const [holder] = await db
      .select({ status: technicians.status, expiryDate: technicians.expiryDate })
      .from(technicians)
      .where(eq(technicians.id, record.technicianId))
      .limit(1);
    return { ...withoutSecrets(record), holder: holder ?? null };
  })));
}
