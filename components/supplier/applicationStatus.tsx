import { StatusPill, type PillTone } from '@/components/dashboard/DashboardCard';
import type { SupplierRegistrationStatus } from '@/types/index';

export const STATUS_LABELS: Record<SupplierRegistrationStatus, string> = {
  submitted: 'Submitted',
  'under-review': 'Under Review',
  approved: 'Approved',
  rejected: 'Rejected',
};

const STATUS_TONE: Record<SupplierRegistrationStatus, PillTone> = {
  submitted: 'neutral',
  'under-review': 'warning',
  approved: 'ok',
  rejected: 'danger',
};

export function ApplicationStatusPill({ status }: { status: SupplierRegistrationStatus }) {
  return <StatusPill tone={STATUS_TONE[status]}>{STATUS_LABELS[status]}</StatusPill>;
}
