import { cn } from '@/lib/utils';

type StatusVariant =
  | 'active' | 'inactive' | 'suspended'
  | 'approved' | 'rejected' | 'pending'
  | 'completed' | 'in-progress' | 'scheduled' | 'cancelled'
  | 'compliant' | 'non-compliant' | 'under-review'
  | string;

const VARIANT_STYLES: Record<string, string> = {
  active:        'bg-[#EEF3EE] text-[#2F4A2F] border border-[#5A7D5A]/30',
  inactive:      'bg-[#F5F5F4] text-[#57534E] border border-[#E5E0DB]',
  suspended:     'bg-red-50 text-red-700 border border-red-200',
  approved:      'bg-[#EEF3EE] text-[#2F4A2F] border border-[#5A7D5A]/30',
  rejected:      'bg-red-50 text-red-700 border border-red-200',
  pending:       'bg-amber-50 text-amber-700 border border-amber-200',
  completed:     'bg-[#EEF3EE] text-[#2F4A2F] border border-[#5A7D5A]/30',
  'in-progress': 'bg-[#F5F5F4] text-[#44403C] border border-[#E5E0DB]',
  scheduled:     'bg-[#F5F5F4] text-[#44403C] border border-[#E5E0DB]',
  cancelled:     'bg-[#F5F5F4] text-[#78716C] border border-[#E5E0DB]',
  compliant:     'bg-[#EEF3EE] text-[#2F4A2F] border border-[#5A7D5A]/30',
  'non-compliant': 'bg-red-50 text-red-700 border border-red-200',
  'under-review':  'bg-amber-50 text-amber-700 border border-amber-200',
};

const DEFAULT_STYLE = 'bg-[#F5F5F4] text-[#44403C] border border-[#E5E0DB]';

interface StatusBadgeProps {
  status: StatusVariant;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const style = VARIANT_STYLES[status.toLowerCase()] ?? DEFAULT_STYLE;
  const displayLabel = label ?? status.charAt(0).toUpperCase() + status.slice(1).replace(/-/g, ' ');

  return (
    <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium', style, className)}>
      {displayLabel}
    </span>
  );
}
