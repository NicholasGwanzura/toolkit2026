import { ComponentType, SVGProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SummaryCardProps {
  label: string;
  value: string | number;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  iconBg?: string;
  iconColor?: string;
  trend?: ReactNode;
  className?: string;
}

export function SummaryCard({
  label,
  value,
  icon: Icon,
  iconBg = 'bg-[#F5F5F4]',
  iconColor = 'text-[#78716C]',
  trend,
  className,
}: SummaryCardProps) {
  return (
    <div className={cn('bg-white rounded-2xl border border-[#E5E0DB] shadow-sm p-5 flex items-start gap-4', className)}>
      {Icon && (
        <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0', iconBg)}>
          <Icon className={cn('h-5 w-5', iconColor)} aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-sm text-[#78716C] font-medium truncate">{label}</p>
        <p className="text-2xl font-bold text-[#1C1917] mt-0.5">{value}</p>
        {trend && <div className="mt-1 text-xs">{trend}</div>}
      </div>
    </div>
  );
}
