// Pure helpers for the admin supplier compliance review screen.
import type { SupplierComplianceApplication } from '@/types/index';

export type ComplianceFilter = 'pending' | 'approved' | 'rejected' | 'all';

export const COMPLIANCE_FILTERS: readonly { key: ComplianceFilter; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

export const CERTIFICATE_TYPE_LABELS: Record<SupplierComplianceApplication['certificateType'], string> = {
  'distribution-compliance': 'Distribution Compliance',
  'nou-reporting': 'NOU Reporting',
  'traceability-audit': 'Traceability Audit',
};

export const COMPLIANCE_STATUS_LABELS: Record<SupplierComplianceApplication['status'], string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  'under-review': 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
};

/** Anything an administrator can still decide on. */
export function isPendingCompliance(status: SupplierComplianceApplication['status']): boolean {
  return status === 'submitted' || status === 'under-review';
}

export function matchesComplianceFilter(status: SupplierComplianceApplication['status'], filter: ComplianceFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'pending') return isPendingCompliance(status);
  return status === filter;
}

export function complianceCounts(rows: readonly Pick<SupplierComplianceApplication, 'status'>[]): Record<ComplianceFilter, number> {
  return {
    pending: rows.filter((r) => isPendingCompliance(r.status)).length,
    approved: rows.filter((r) => r.status === 'approved').length,
    rejected: rows.filter((r) => r.status === 'rejected').length,
    all: rows.length,
  };
}

/** Returns the trimmed reason, or null when it is missing. Used on both sides of the API. */
export function cleanRejectionReason(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, 1000) : null;
}
