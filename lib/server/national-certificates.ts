import { and, desc, eq, isNull, like, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { nationalCertificates, technicians } from '@/db/schema/index';
import { certificateBlockedReason } from '@/lib/certificate-eligibility';
import {
  certificateExpiryFor,
  formatCertificateNumber,
  nationalCertificateStatus,
  nextSequence,
  numberPrefix,
  type NationalCertificateKind,
  type NationalCertificateStatus,
} from '@/lib/national-certificate';
import { expiryState, harareDate } from '@/lib/verification-status';
import { recordAuditEvent } from '@/lib/server/audit';
import { generateCertificateToken } from '@/lib/server/certificate-token';

export type NationalCertificateRow = typeof nationalCertificates.$inferSelect;
type TechnicianRow = typeof technicians.$inferSelect;

export class IssueBlockedError extends Error {
  constructor(message: string, readonly status: 404 | 409) {
    super(message);
  }
}

/** Licence classes the technician still holds (expired qualifications are not printed). */
export function heldLicenceClasses(technician: Pick<TechnicianRow, 'certifications'>): string[] {
  const certifications = (technician.certifications ?? []) as Array<{ name?: string; type?: string; status?: string; expiryDate?: string }>;
  const classes = new Set<string>();
  for (const certification of certifications) {
    if (certification.status === 'expired' || expiryState(certification.expiryDate) === 'expired') continue;
    const label = (certification.name || certification.type || '').trim();
    if (label) classes.add(label);
  }
  return [...classes];
}

/** The API shape. Includes the token: only authorised staff and the holder ever receive it. */
export function serializeNationalCertificate(row: NationalCertificateRow, now: Date = new Date()) {
  return {
    id: row.id,
    kind: row.kind,
    technicianId: row.technicianId,
    certificateNumber: row.certificateNumber,
    verificationToken: row.verificationToken,
    holderName: row.holderName,
    registrationNumber: row.registrationNumber,
    scope: row.scope,
    licenceClasses: row.licenceClasses,
    issuedAt: row.issuedAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    issuedBy: row.issuedBy,
    status: nationalCertificateStatus(row, now) as NationalCertificateStatus,
    revokedAt: row.revokedAt?.toISOString() ?? null,
    revokedReason: row.revokedReason ?? null,
    revokedBy: row.revokedBy ?? null,
    supersededAt: row.supersededAt?.toISOString() ?? null,
    supersededBy: row.supersededBy ?? null,
  };
}

export type SerializedNationalCertificate = ReturnType<typeof serializeNationalCertificate>;

/** The current (not replaced) document of a kind for a technician, plus everything before it. */
export async function getCurrentAndHistory(technicianId: string, kind: NationalCertificateKind) {
  const rows = await db
    .select()
    .from(nationalCertificates)
    .where(and(eq(nationalCertificates.technicianId, technicianId), eq(nationalCertificates.kind, kind)))
    .orderBy(desc(nationalCertificates.issuedAt));
  const current = rows.find((row) => !row.supersededAt) ?? null;
  return { current, history: rows.filter((row) => row !== current) };
}

/**
 * Issues a document (or reissues, replacing the current one). Refuses unless the technician is
 * active and in date. The number comes from a counter read under an advisory lock inside the same
 * transaction as the insert; the unique constraint is the backstop.
 */
export async function issueNationalCertificate(params: {
  technicianId: string;
  kind: NationalCertificateKind;
  issuedBy: string;
  issuedByRole?: string;
  now?: Date;
}): Promise<NationalCertificateRow> {
  const now = params.now ?? new Date();
  const [technician] = await db.select().from(technicians).where(eq(technicians.id, params.technicianId)).limit(1);
  if (!technician) throw new IssueBlockedError('Technician not found', 404);
  const blocked = certificateBlockedReason(technician, now);
  if (blocked) throw new IssueBlockedError(blocked, 409);
  const expiresAt = certificateExpiryFor(technician.expiryDate);
  if (!expiresAt) throw new IssueBlockedError('This technician has no registration expiry date on record.', 409);
  const year = Number((harareDate(now) ?? '').slice(0, 4)) || now.getUTCFullYear();

  const created = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('national_certificate_number'))`);
    const prefix = numberPrefix(params.kind, year);
    const existing = await tx
      .select({ number: nationalCertificates.certificateNumber })
      .from(nationalCertificates)
      .where(like(nationalCertificates.certificateNumber, `${prefix}%`));
    const certificateNumber = formatCertificateNumber(params.kind, year, nextSequence(existing.map((row) => row.number), params.kind, year));

    // Retire the current one first so the one-current-per-technician index is free for the new row.
    const retired = await tx
      .update(nationalCertificates)
      .set({ supersededAt: now })
      .where(and(
        eq(nationalCertificates.technicianId, technician.id),
        eq(nationalCertificates.kind, params.kind),
        isNull(nationalCertificates.supersededAt),
      ))
      .returning({ id: nationalCertificates.id });

    const [row] = await tx
      .insert(nationalCertificates)
      .values({
        kind: params.kind,
        technicianId: technician.id,
        certificateNumber,
        verificationToken: generateCertificateToken(),
        holderName: technician.name,
        registrationNumber: technician.registrationNumber,
        scope: technician.specialization,
        licenceClasses: heldLicenceClasses(technician),
        issuedAt: now,
        expiresAt,
        issuedBy: params.issuedBy,
      })
      .returning();
    if (retired.length > 0) {
      await tx
        .update(nationalCertificates)
        .set({ supersededBy: row.id })
        .where(and(
          eq(nationalCertificates.technicianId, technician.id),
          eq(nationalCertificates.kind, params.kind),
          sql`${nationalCertificates.supersededAt} is not null and ${nationalCertificates.supersededBy} is null and ${nationalCertificates.id} <> ${row.id}`,
        ));
    }
    return { row, replaced: retired.length };
  });

  await recordAuditEvent({
    entityType: 'national_certificate',
    entityId: created.row.id,
    action: created.replaced ? 'national_certificate_reissued' : 'national_certificate_issued',
    newStatus: 'valid',
    performedBy: params.issuedBy,
    performedByRole: params.issuedByRole,
    notes: `${created.row.certificateNumber} for ${technician.registrationNumber}`,
  }).catch(() => undefined);
  return created.row;
}

/** Revokes a document. Revoking twice keeps the first date, reason and person. */
export async function revokeNationalCertificate(params: {
  id: string;
  reason: string;
  revokedBy: string;
  revokedByRole?: string;
}): Promise<{ row: NationalCertificateRow; alreadyRevoked: boolean } | null> {
  const [existing] = await db.select().from(nationalCertificates).where(eq(nationalCertificates.id, params.id)).limit(1);
  if (!existing) return null;
  if (existing.revokedAt) return { row: existing, alreadyRevoked: true };
  const [updated] = await db
    .update(nationalCertificates)
    .set({ revokedAt: new Date(), revokedReason: params.reason, revokedBy: params.revokedBy })
    .where(and(eq(nationalCertificates.id, params.id), isNull(nationalCertificates.revokedAt)))
    .returning();
  if (!updated) {
    const [current] = await db.select().from(nationalCertificates).where(eq(nationalCertificates.id, params.id)).limit(1);
    return { row: current ?? existing, alreadyRevoked: true };
  }
  await recordAuditEvent({
    entityType: 'national_certificate',
    entityId: updated.id,
    action: 'national_certificate_revoked',
    previousStatus: 'valid',
    newStatus: 'revoked',
    performedBy: params.revokedBy,
    performedByRole: params.revokedByRole,
    notes: `${updated.certificateNumber} ${params.reason}`.trim(),
  }).catch(() => undefined);
  return { row: updated, alreadyRevoked: false };
}
