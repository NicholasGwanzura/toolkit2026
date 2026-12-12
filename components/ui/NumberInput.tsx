'use client';

import { useState, type InputHTMLAttributes } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
};

/** What to keep when the field loses focus: the typed number held at its minimum, or null to restore the old value. */
export function settleNumber(draft: string, min?: number): number | null {
  const parsed = Number(draft);
  if (!draft.trim() || !Number.isFinite(parsed)) return null;
  return min !== undefined ? Math.max(min, parsed) : parsed;
}

/**
 * A number field that can be cleared and retyped. While typing it keeps the raw text and passes on
 * only numbers that are already at or above the minimum; the minimum is applied on leaving the field.
 */
export function NumberInput({ value, onChange, min, max, onBlur, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      value={draft ?? String(value)}
      onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        const parsed = Number(raw);
        if (raw.trim() && Number.isFinite(parsed) && (min === undefined || parsed >= min)) onChange(parsed);
      }}
      onBlur={(event) => {
        if (draft !== null) {
          const settled = settleNumber(draft, min);
          if (settled !== null && settled !== value) onChange(settled);
          setDraft(null);
        }
        onBlur?.(event);
      }}
    />
  );
}
