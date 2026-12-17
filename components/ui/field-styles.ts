// Class strings for form controls. No 'use client' so server components can call controlClass().

export const cx = (...parts: unknown[]) => parts.filter(Boolean).join(' ');

/** Box styling shared by Input, Select, Textarea and the global safety net. */
export const CONTROL_BASE =
  'block w-full rounded-lg border border-[#D6D3D1] bg-white text-[15px] leading-6 text-[#1C1917] ' +
  'placeholder:text-[#A8A29E] outline-none transition-[border-color,box-shadow] duration-150 ' +
  'hover:border-[#A8A29E] ' +
  'focus:border-[#1C1917] focus:ring-[3px] focus:ring-[rgba(28,25,23,0.12)] ' +
  'disabled:cursor-not-allowed disabled:bg-[#F5F5F4] disabled:text-[#A8A29E] disabled:hover:border-[#D6D3D1] ' +
  '[&[readonly]]:bg-[#FAFAF9] aria-[invalid=true]:border-[#B91C1C] aria-[invalid=true]:hover:border-[#B91C1C] aria-[invalid=true]:focus:ring-[rgba(185,28,28,0.12)]';

export const CONTROL_ERROR =
  '!border-[#B91C1C] hover:!border-[#B91C1C] focus:!border-[#B91C1C] focus:!ring-[rgba(185,28,28,0.12)]';

export const SIZE = { md: 'h-11 px-3', sm: 'h-7 px-2.5 text-xs' } as const;
export type Size = keyof typeof SIZE;

const CHEVRON_BG = 'select-chevron appearance-none pr-10';

/**
 * Class string for raw <input>, <select> or <textarea> elements that cannot use the components
 * (for example inside table cells or a cloned FormField child). Same look as Input/Select/Textarea.
 */
export function controlClass(kind: 'input' | 'select' | 'textarea' = 'input', opts: { size?: Size; mono?: boolean; className?: string } = {}) {
  const { size = 'md', mono, className } = opts;
  return cx(
    CONTROL_BASE,
    kind === 'textarea' ? 'px-3 py-2.5' : SIZE[size],
    kind === 'select' && CHEVRON_BG,
    mono && 'font-mono',
    className,
  );
}

