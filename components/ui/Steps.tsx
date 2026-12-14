'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StepItem {
  id: string;
  label: string;
  /** Optional one-line hint shown under the label on wide screens. */
  hint?: string;
}

interface StepsProps {
  steps: readonly StepItem[];
  /** Index of the current step, from 0. */
  current: number;
  /** When given, finished steps become buttons so the user can go back. */
  onStepClick?: (index: number) => void;
  className?: string;
}

/**
 * Step indicator for multi-part forms. House rule: break long forms into three steps where possible
 * (for example Details → Documents → Review And Submit), and finish with a review step.
 */
export function Steps({ steps, current, onStepClick, className }: StepsProps) {
  return (
    <nav aria-label="Progress" className={className}>
      <ol className="flex gap-2">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const clickable = done && !!onStepClick;
          const content = (
            <>
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs',
                    done && 'border-[#5A7D5A] bg-[#5A7D5A] text-white',
                    active && 'border-[#1C1917] bg-[#1C1917] text-white',
                    !done && !active && 'border-[#D6D3D1] text-[#78716C]',
                  )}
                  aria-hidden="true"
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span className={cn('text-sm font-medium', active ? 'text-[#1C1917]' : 'hidden text-[#57534E] sm:inline')}>
                  {step.label}
                </span>
              </span>
              {step.hint && <span className="mt-1 hidden text-xs text-[#78716C] sm:block">{step.hint}</span>}
            </>
          );
          const barClass = cn(
            'flex h-full w-full flex-col border-t-2 pt-2 text-left',
            done ? 'border-[#5A7D5A]' : active ? 'border-[#1C1917]' : 'border-[#E5E0DB]',
          );
          return (
            <li key={step.id} aria-current={active ? 'step' : undefined} className={cn(active ? 'min-w-0 flex-1 sm:flex-1' : 'flex-none sm:min-w-0 sm:flex-1')}>
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick(index)}
                  className={cn(barClass, 'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]')}
                >
                  {content}
                </button>
              ) : (
                <div className={barClass}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
