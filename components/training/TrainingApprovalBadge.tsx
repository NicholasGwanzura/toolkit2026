import { StatusBadge } from '@/components/ui/StatusBadge';
import { approvalLabel } from '@/lib/training-approval';

/** Approval state of a training: Awaiting HEVACRAZ Approval (amber), Approved, Rejected. */
export function TrainingApprovalBadge({ status }: { status: string }) {
  const variant = status === 'pending_approval' ? 'pending' : status === 'rejected' ? 'rejected' : status === 'cancelled' ? 'cancelled' : 'approved';
  return <StatusBadge status={variant} label={approvalLabel(status)} />;
}
