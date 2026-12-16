import { CheckCircle2, Clock, FileEdit, RotateCcw } from 'lucide-react';
import type { CourseStatus } from '@/lib/platformStore';
import { cn } from '@/lib/utils';
import { BADGE_SIZE } from '@/components/ui/compact';

export const STATUS_META: Record<CourseStatus, { label: string; hint: string; className: string; icon: typeof Clock }> = {
  draft: { label: 'Draft', hint: 'Only you can see it. Not yet submitted.', className: 'border-[#E5E0DB] bg-[#F5F5F4] text-[#44403C]', icon: FileEdit },
  pending_nou: { label: 'Awaiting Admin Approval', hint: 'An administrator is reviewing it. You cannot edit it meanwhile.', className: 'border-amber-200 bg-amber-50 text-amber-800', icon: Clock },
  approved: { label: 'Approved', hint: 'Live for learners. Ask an administrator if it needs changing.', className: 'border-[#7A6A54]/30 bg-[#F1ECE4] text-[#5C4F3C]', icon: CheckCircle2 },
  rejected: { label: 'Needs Changes', hint: 'An administrator sent it back. Fix what they asked for and submit again.', className: 'border-red-200 bg-red-50 text-red-800', icon: RotateCcw },
};

/** The status as a label with an icon, so it never depends on colour alone. */
export function StatusPill({ status, className }: { status: CourseStatus; className?: string }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span className={cn(BADGE_SIZE, 'gap-1.5 whitespace-nowrap', meta.className, className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export const isEditable = (status: CourseStatus) => status === 'draft' || status === 'rejected';
