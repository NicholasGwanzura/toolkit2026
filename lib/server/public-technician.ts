import type { technicians } from '@/db/schema/index';
import type { Technician } from '@/types/index';
import { expiryState, type PublicTechnicianRecord } from '@/lib/verification-status';

// Public verification never returns direct contact details. IDs are deliberately available
// in search results, so returning contacts for an exact ID would still enable enumeration.
export function toPublicTechnician(row: typeof technicians.$inferSelect): Technician {
  return {
    id: row.id,
    name: row.name,
    nationalId: '',
    registrationNumber: row.registrationNumber,
    region: row.region,
    province: row.province,
    district: row.district,
    contactNumber: '',
    email: undefined,
    specialization: row.specialization,
    certifications: row.certifications as Technician['certifications'],
    trainingHistory: [],
    employmentStatus: row.employmentStatus as Technician['employmentStatus'],
    employer: row.employer ?? undefined,
    refrigerantsHandled: row.refrigerantsHandled as string[],
    registrationDate: row.registrationDate,
    expiryDate: row.expiryDate,
    status: row.status as Technician['status'],
    lastRenewalDate: row.lastRenewalDate ?? undefined,
    nextRenewalDate: row.nextRenewalDate ?? undefined,
  };
}

export type PublicLookupTechnician = PublicTechnicianRecord;

/**
 * What the PUBLIC verification lookup returns. Deliberately minimal, because anyone can search:
 * no employer, district, registration date, contact details or certificate numbers.
 */
export function toPublicLookupTechnician(row: typeof technicians.$inferSelect): PublicLookupTechnician {
  const certifications = (row.certifications ?? []) as Array<{ name?: string; type?: string; status?: string; expiryDate?: string }>;
  const classes = new Set<string>();
  for (const certification of certifications) {
    // Only what is still held: an expired or lapsed qualification is not listed.
    if (certification.status === 'expired' || expiryState(certification.expiryDate) === 'expired') continue;
    const label = (certification.name || certification.type || '').trim();
    if (label) classes.add(label);
  }
  return {
    id: row.id,
    name: row.name,
    registrationNumber: row.registrationNumber,
    province: row.province,
    status: row.status as Technician['status'],
    expiryDate: row.expiryDate,
    licenceClasses: [...classes],
  };
}
