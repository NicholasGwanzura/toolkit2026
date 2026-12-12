import { index, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { technicians } from './technicians';

export const nationalCertificateKindEnum = pgEnum('national_certificate_kind', ['certificate', 'id_card']);

// One table for both documents a registered technician can be issued: the National Certificate of
// Competency and the ID card. They share a lifecycle (issue, reissue, revoke), the same public
// verification path and the same number/token scheme, so keeping them together avoids two copies of it.
export const nationalCertificates = pgTable('national_certificates', {
  id: uuid('id').primaryKey().defaultRandom(),
  kind: nationalCertificateKindEnum('kind').notNull(),
  technicianId: uuid('technician_id').notNull().references(() => technicians.id),
  // Server generated: HEVACRAZ-NC-YYYY-NNNNNN (certificate) or HEVACRAZ-ID-YYYY-NNNNNN (ID card serial).
  certificateNumber: text('certificate_number').notNull().unique(),
  // 256-bit random secret carried by the QR code. Stored as issued, like the course certificate token,
  // so the QR can be drawn again from the stored record; compared in constant time.
  verificationToken: text('verification_token').notNull().unique(),
  // What the document says, fixed at issue so a later rename or class change cannot alter a printed one.
  holderName: text('holder_name').notNull(),
  registrationNumber: text('registration_number').notNull(),
  // The certified scope (the technician's specialisation) and licence classes held at issue.
  scope: text('scope').notNull().default(''),
  licenceClasses: jsonb('licence_classes').$type<string[]>().notNull().default([]),
  issuedAt: timestamp('issued_at', { withTimezone: true }).defaultNow().notNull(),
  // The technician's registration expiry at issue (end of that day in Zimbabwe time).
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  issuedBy: text('issued_by').notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  revokedReason: text('revoked_reason'),
  revokedBy: text('revoked_by'),
  // Set when a newer document replaces this one. supersededAt is written first so the partial
  // unique index below always has exactly one current document per technician and kind.
  supersededAt: timestamp('superseded_at', { withTimezone: true }),
  supersededBy: uuid('superseded_by'),
}, (table) => [
  index('national_certificates_technician_idx').on(table.technicianId, table.kind),
  uniqueIndex('national_certificates_current_idx').on(table.technicianId, table.kind).where(sql`${table.supersededAt} is null`),
]);
