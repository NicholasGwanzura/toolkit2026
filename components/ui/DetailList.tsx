import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface DetailItem {
  label: string;
  value: ReactNode;
  /** Render the value in the monospace face: IDs, numbers, dates, emails, phones. */
  mono?: boolean;
}

interface DetailListProps {
  items: readonly DetailItem[];
  /** Columns on wide screens. Items always stack label-above-value, one per row on phones. */
  columns?: 1 | 2 | 3;
  className?: string;
}

const COLS = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' } as const;

/** Stacked label/value pairs. House rule: stack record details instead of running them together on one line. */
export function DetailList({ items, columns = 2, className }: DetailListProps) {
  return (
    <dl className={cn('grid grid-cols-1 gap-x-6 gap-y-4', COLS[columns], className)}>
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-xs font-medium text-[#78716C]">{item.label}</dt>
          <dd className={cn('mt-1 break-words text-sm text-[#1C1917]', item.mono && 'font-mono text-[13px]')}>
            {item.value ?? '—'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Inline metadata (IDs, dates, counts) in the monospace face. */
export function Meta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('font-mono text-[13px] text-[#57534E]', className)}>{children}</span>;
}
