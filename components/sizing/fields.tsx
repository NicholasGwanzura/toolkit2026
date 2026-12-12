'use client';

import { useId, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import { NumberInput } from '@/components/ui/NumberInput';

export const INPUT_BASE =
  'w-full min-h-12 rounded-md border bg-white px-3 text-base font-medium text-[#1C1917] outline-none transition-colors placeholder:text-[#A8A29E] focus-visible:border-[#1C1917] focus-visible:ring-2 focus-visible:ring-[#B45309]';

/** Card surface used by every group of fields and results. */
export function Panel({ children, className = '', tone = 'default' }: { children: ReactNode; className?: string; tone?: 'default' | 'muted' | 'dark' }) {
  const tones = {
    default: 'border-[#E5E0DB] bg-white text-[#1C1917]',
    muted: 'border-[#E5E0DB] bg-[#FAFAF9] text-[#1C1917]',
    dark: 'border-[#1C1917] bg-[#1C1917] text-white',
  };
  return <div className={`rounded-lg border p-4 sm:p-6 ${tones[tone]} ${className}`}>{children}</div>;
}

export function GroupTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="space-y-1">
      <h3 className="text-base font-semibold text-[#1C1917]">{children}</h3>
      {hint && <p className="text-sm leading-6 text-[#57534E]">{hint}</p>}
    </div>
  );
}

/** One line of help in sentence case. */
export function HelpNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-2 text-sm leading-6 text-[#57534E]">
      <Info className="mt-1 h-4 w-4 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Notice({ tone, children, role }: { tone: 'warning' | 'error'; children: ReactNode; role?: 'alert' | 'note' }) {
  const styles = tone === 'error'
    ? 'border-[#DC2626] bg-[#FEF2F2] text-[#7F1D1D]'
    : 'border-[#B45309]/40 bg-[#FFFBEB] text-[#78350F]';
  return <div role={role} className={`rounded-md border px-3 py-2 text-sm leading-6 ${styles}`}>{children}</div>;
}

interface FieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number | 'any';
  hint?: string;
  error?: string;
  list?: string;
}

/** A numeric field with its unit inside the box, a numeric keyboard on phones and an inline error. */
export function Field({ label, value, onChange, unit, min, max, step = 'any', hint, error, list }: FieldProps) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-[#1C1917]">{label}</label>
      <div className="relative">
        <NumberInput
          id={id}
          list={list}
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${INPUT_BASE} ${unit ? 'pr-16' : ''} ${error ? 'border-[#DC2626]' : 'border-[#E5E0DB]'}`}
        />
        {unit && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-[#78716C]">{unit}</span>}
      </div>
      {hint && !error && <p id={`${id}-hint`} className="text-sm leading-5 text-[#78716C]">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm font-medium leading-5 text-[#B91C1C]">{error}</p>}
    </div>
  );
}

export function SelectField({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-[#1C1917]">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${INPUT_BASE} border-[#E5E0DB]`}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );
}

/** A range slider with its value shown beside it, for settings with a narrow useful range. */
export function SliderField({ label, value, min, max, step = 1, unit, onChange, hint }: {
  label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void; hint?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-[#1C1917]">{label}</label>
        <span className="text-base font-semibold tabular-nums text-[#1C1917]">{value}{unit}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full accent-[#5A7D5A]"
      />
      <div className="flex justify-between text-xs text-[#78716C]"><span>{min}{unit}</span><span>{max}{unit}</span></div>
      {hint && <p className="text-sm leading-5 text-[#78716C]">{hint}</p>}
    </div>
  );
}

/** A row of large selectable chips. */
export function ChipGroup<T extends string>({ label, value, options, onChange, columns }: {
  label: string;
  value: T | null;
  options: Array<{ value: T; label: string; sub?: string }>;
  onChange: (value: T) => void;
  columns?: string;
}) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-semibold text-[#1C1917]">{label}</legend>
      <div className={`grid gap-2 ${columns ?? 'grid-cols-3'}`} role="radiogroup" aria-label={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={`min-h-12 rounded-md border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 ${
                selected ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white text-[#1C1917] hover:bg-[#FAFAF9]'
              }`}
            >
              <span className="block">{option.label}</span>
              {option.sub && <span className={`block text-xs font-normal ${selected ? 'text-white/80' : 'text-[#78716C]'}`}>{option.sub}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A big number with its unit, for results. */
export function BigNumber({ value, unit, tone = 'light' }: { value: string; unit: string; tone?: 'light' | 'dark' }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={`text-4xl font-bold tabular-nums sm:text-5xl ${tone === 'dark' ? 'text-white' : 'text-[#1C1917]'}`}>{value}</span>
      <span className={`text-lg font-medium ${tone === 'dark' ? 'text-white/70' : 'text-[#57534E]'}`}>{unit}</span>
    </p>
  );
}
