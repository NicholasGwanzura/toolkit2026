'use client';

import Link from 'next/link';
import { cloneElement, useState, type FocusEvent, type ReactElement, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { firstInvalidField, type FieldErrors } from '@/lib/form-validation';

/**
 * Shows an error once the user has left a filled-in field, or has tried to submit.
 * Put `onBlur` on the <form>; call `check()` on submit, which focuses the first invalid field.
 */
export function useFieldErrors(errors: FieldErrors) {
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  const errorFor = (id: string) => (submitted || touched.has(id) ? errors[id] : undefined);

  return {
    errorFor,
    invalidCount: submitted ? Object.values(errors).filter(Boolean).length : 0,
    onBlur: (event: FocusEvent<HTMLFormElement>) => {
      const target = event.target as unknown as HTMLInputElement;
      if (target.id && target.value) setTouched((current) => new Set(current).add(target.id));
    },
    check: () => {
      setSubmitted(true);
      const first = firstInvalidField(errors);
      if (first) document.getElementById(first)?.focus();
      return !first;
    },
  };
}

/** A label tied to its control, with an optional hint and an error beside the field. */
export function FormField({
  id,
  label,
  required = false,
  error,
  hint,
  children,
}: {
  id: string;
  label: ReactNode;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  children: ReactElement<Record<string, unknown>>;
}) {
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="block text-sm font-medium leading-5 text-[#1C1917]">
        {label}
        {required ? <span aria-hidden="true" className="ml-0.5 text-[#B91C1C]">*</span> : null}
      </label>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
        'aria-required': required || undefined,
      })}
      {hint ? <p id={`${id}-hint`} className="text-[13px] leading-5 text-[#78716C]">{hint}</p> : null}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="flex items-start gap-1.5 text-[13px] font-medium leading-5 text-[#B91C1C]">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  ) : null;
}

export function RequiredNote() {
  return <p className="text-[13px] text-[#78716C]">Fields marked <span className="text-[#B91C1C]">*</span> are required.</p>;
}

/** The consent tick box, with the documents being agreed to linked right where consent is given. */
export function ConsentCheckbox({
  id,
  checked,
  onChange,
  error,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  children: ReactNode;
}) {
  const link = 'font-semibold underline underline-offset-2 text-[#1C1917]';
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-links ${id}-error` : `${id}-links`}
          className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer accent-[#1C1917] outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(28,25,23,0.25)] focus-visible:ring-offset-1"
        />
        <div className="text-sm text-gray-600 leading-relaxed">
          <label htmlFor={id} className="cursor-pointer">{children}</label>
          <p id={`${id}-links`} className="mt-1">
            Read the <Link href="/privacy" target="_blank" className={link}>Privacy Notice</Link> and{' '}
            <Link href="/terms" target="_blank" className={link}>Terms of Use</Link> (open in a new tab).
          </p>
        </div>
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** Announced next to the submit button when a submit is refused. */
export function FormProblems({ count, error }: { count: number; error?: string | null }) {
  const message = error ?? (count > 0 ? `Please fix the ${count === 1 ? 'highlighted field' : `${count} highlighted fields`} above.` : null);
  if (!message) return null;
  return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p>;
}
