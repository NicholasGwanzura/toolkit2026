'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertCircle, ChevronDown, Search, X } from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Shared class strings                                                */
/* ------------------------------------------------------------------ */

import { CONTROL_BASE, CONTROL_ERROR, SIZE, cx, type Size } from '@/components/ui/field-styles';
export { CONTROL_BASE, controlClass } from '@/components/ui/field-styles';

/* ------------------------------------------------------------------ */
/* Field wrapper                                                       */
/* ------------------------------------------------------------------ */

export interface FieldProps {
  label?: ReactNode;
  /** Show a red asterisk after the label. */
  required?: boolean;
  /** Show a quiet "Optional" marker after the label. */
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** Id of the control. Generated when omitted; the render-prop receives it. */
  id?: string;
  className?: string;
  /** Visually hide the label but keep it for screen readers. */
  hideLabel?: boolean;
  children: ReactNode | ((a11y: ControlA11y) => ReactNode);
}

export interface ControlA11y {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

/**
 * Label, control, hint and error with the id wiring done for you.
 * Pass a function as children to receive { id, aria-describedby, aria-invalid } and spread them on the control.
 */
export function Field({ label, required, optional, hint, error, id, className, hideLabel, children }: FieldProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  const hintId = hint && !error ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const a11y: ControlA11y = {
    id: fieldId,
    'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
    'aria-invalid': error ? true : undefined,
  };
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      {label != null && (
        <label htmlFor={fieldId} className={cx('text-sm font-medium leading-5 text-[#1C1917]', hideLabel && 'sr-only')}>
          {label}
          {required && <span aria-hidden="true" className="ml-0.5 text-[#B91C1C]">*</span>}
          {optional && !required && <span className="ml-1.5 text-[13px] font-normal text-[#78716C]">Optional</span>}
        </label>
      )}
      {typeof children === 'function' ? children(a11y) : children}
      {hintId && <p id={hintId} className="text-[13px] leading-5 text-[#78716C]">{hint}</p>}
      {errorId && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-[13px] font-medium leading-5 text-[#B91C1C]">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/** Small heading that groups related fields in long forms. */
export function FormSection({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cx('min-w-0 space-y-4 border-0 p-0', className)}>
      <legend className="mb-1 w-full border-b border-[#E7E5E4] pb-2 text-xs font-semibold text-[#57534E]">{title}</legend>
      {description && <p className="text-[13px] leading-5 text-[#78716C]">{description}</p>}
      {children}
    </fieldset>
  );
}

/** 1 column on phones, 2 on desktop. */
export function FieldGrid({ children, cols = 2, className }: { children: ReactNode; cols?: 1 | 2 | 3; className?: string }) {
  const map = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' } as const;
  return <div className={cx('grid grid-cols-1 gap-4', map[cols], className)}>{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Field label. When given, the Input renders inside a Field. */
  label?: ReactNode;
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** Leading icon element, e.g. <Mail className="h-4 w-4" />. */
  icon?: ReactNode;
  /** Trailing unit or suffix such as kg, kPa, °C. */
  unit?: ReactNode;
  /** Trailing element (e.g. a show-password button). Receives pointer events. */
  trailing?: ReactNode;
  /** Use the monospace face for identifiers, phone numbers and amounts. */
  mono?: boolean;
  size?: Size;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, optional, hint, error, icon, unit, trailing, mono, size = 'md', className, wrapperClassName, id, required, ...rest },
  ref,
) {
  const control = (a11y?: ControlA11y) => (
    <div className="relative">
      {icon && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[#78716C] [&>svg]:h-4 [&>svg]:w-4" aria-hidden="true">{icon}</span>
      )}
      <input
        ref={ref}
        {...a11y}
        {...(a11y ? {} : { id, 'aria-invalid': error ? true : undefined })}
        required={required}
        {...rest}
        className={cx(
          CONTROL_BASE, SIZE[size],
          icon && 'pl-10',
          (unit || trailing) && (unit && trailing ? 'pr-24' : unit ? 'pr-14' : 'pr-11'),
          mono && 'font-mono tabular-nums',
          error && CONTROL_ERROR,
          className,
        )}
      />
      {unit && (
        <span className={cx('pointer-events-none absolute inset-y-0 flex items-center text-sm text-[#78716C]', trailing ? 'right-11' : 'right-3')}>{unit}</span>
      )}
      {trailing && <span className="absolute inset-y-0 right-1 flex items-center">{trailing}</span>}
    </div>
  );
  if (label == null && !hint && !error) return wrapperClassName ? <div className={wrapperClassName}>{control()}</div> : control();
  return (
    <Field label={label} required={required} optional={optional} hint={hint} error={error} id={id} className={wrapperClassName}>
      {(a11y) => control(a11y)}
    </Field>
  );
});

/* ------------------------------------------------------------------ */
/* Select                                                              */
/* ------------------------------------------------------------------ */

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: ReactNode;
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  mono?: boolean;
  size?: Size;
  wrapperClassName?: string;
}

/** Styled native select with a chevron. Pass <option>s as children. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, optional, hint, error, mono, size = 'md', className, wrapperClassName, id, required, children, ...rest },
  ref,
) {
  const control = (a11y?: ControlA11y) => (
    <div className="relative">
      <select
        ref={ref}
        {...a11y}
        {...(a11y ? {} : { id, 'aria-invalid': error ? true : undefined })}
        required={required}
        {...rest}
        className={cx(CONTROL_BASE, SIZE[size], 'appearance-none pr-10', mono && 'font-mono', error && CONTROL_ERROR, className)}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
    </div>
  );
  if (label == null && !hint && !error) return wrapperClassName ? <div className={wrapperClassName}>{control()}</div> : control();
  return (
    <Field label={label} required={required} optional={optional} hint={hint} error={error} id={id} className={wrapperClassName}>
      {(a11y) => control(a11y)}
    </Field>
  );
});

/* ------------------------------------------------------------------ */
/* Textarea                                                            */
/* ------------------------------------------------------------------ */

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  mono?: boolean;
  /** Grow with the content instead of showing a scrollbar. */
  autoHeight?: boolean;
  wrapperClassName?: string;
}

/** Textarea with optional auto height and a live character count when maxLength is set. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, optional, hint, error, mono, autoHeight, className, wrapperClassName, id, required, maxLength, value, defaultValue, onChange, rows = 4, ...rest },
  ref,
) {
  const inner = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => inner.current as HTMLTextAreaElement);
  const resize = useCallback(() => {
    const el = inner.current;
    if (!autoHeight || !el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [autoHeight]);
  useEffect(resize, [resize, value]);
  const length = typeof value === 'string' ? value.length : typeof defaultValue === 'string' ? defaultValue.length : 0;

  const control = (a11y?: ControlA11y) => (
    <div className="relative">
      <textarea
        ref={inner}
        {...a11y}
        {...(a11y ? {} : { id, 'aria-invalid': error ? true : undefined })}
        required={required}
        rows={rows}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => { onChange?.(e); resize(); }}
        {...rest}
        className={cx(CONTROL_BASE, 'px-3 py-2.5', autoHeight ? 'resize-none overflow-hidden' : 'resize-y', maxLength && 'pb-7', mono && 'font-mono', error && CONTROL_ERROR, className)}
      />
      {maxLength != null && typeof value === 'string' && (
        <span className="pointer-events-none absolute bottom-1.5 right-3 text-xs tabular-nums text-[#78716C]" aria-hidden="true">{length}/{maxLength}</span>
      )}
    </div>
  );
  if (label == null && !hint && !error) return wrapperClassName ? <div className={wrapperClassName}>{control()}</div> : control();
  return (
    <Field label={label} required={required} optional={optional} hint={hint} error={error} id={id} className={wrapperClassName}>
      {(a11y) => control(a11y)}
    </Field>
  );
});

/* ------------------------------------------------------------------ */
/* Checkbox and Radio                                                  */
/* ------------------------------------------------------------------ */

interface ChoiceProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

const CHOICE_BOX =
  'mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer accent-[#1C1917] outline-none transition-shadow ' +
  'focus-visible:ring-[3px] focus-visible:ring-[rgba(28,25,23,0.25)] focus-visible:ring-offset-1 ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

function Choice({ type, label, description, error, className, wrapperClassName, id, ref, ...rest }: ChoiceProps & { type: 'checkbox' | 'radio' }) {
  const auto = useId();
  const fieldId = id ?? auto;
  const descId = description ? `${fieldId}-desc` : undefined;
  return (
    <div className={wrapperClassName}>
      <label htmlFor={fieldId} className={cx('flex items-start gap-3 text-sm leading-6 text-[#1C1917]', rest.disabled ? 'cursor-not-allowed text-[#A8A29E]' : 'cursor-pointer')}>
        <input
          ref={ref}
          id={fieldId}
          type={type}
          aria-describedby={descId}
          aria-invalid={error ? true : undefined}
          {...rest}
          className={cx(CHOICE_BOX, type === 'checkbox' ? 'rounded-[4px]' : 'rounded-full', error && 'outline outline-2 outline-[#B91C1C]', className)}
        />
        <span className="min-w-0">
          <span className="block font-medium">{label}</span>
          {description && <span id={descId} className="block text-[13px] font-normal leading-5 text-[#78716C]">{description}</span>}
        </span>
      </label>
      {error && <div className="mt-1.5 pl-[30px]"><FieldError>{error}</FieldError></div>}
    </div>
  );
}

export function Checkbox(props: ChoiceProps) {
  return <Choice {...props} type="checkbox" />;
}

export function Radio(props: ChoiceProps) {
  return <Choice {...props} type="radio" />;
}

/* ------------------------------------------------------------------ */
/* SearchInput                                                         */
/* ------------------------------------------------------------------ */

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'value' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name (search boxes rarely show a visible label). */
  label?: string;
  size?: Size;
  wrapperClassName?: string;
}

/** Pill-shaped search box with a leading search icon and a clear button. */
export function SearchInput({ value, onChange, label = 'Search', size = 'md', className, wrapperClassName, placeholder = 'Search', ...rest }: SearchInputProps) {
  return (
    <div className={cx('relative', wrapperClassName)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...rest}
        className={cx(CONTROL_BASE, SIZE[size], '!rounded-full pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden', className)}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#78716C] outline-none hover:bg-[#F5F5F4] hover:text-[#1C1917] focus-visible:ring-[3px] focus-visible:ring-[rgba(28,25,23,0.25)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
