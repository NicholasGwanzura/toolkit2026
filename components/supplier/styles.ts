import { controlClass } from '@/components/ui/field-styles';
// Shared class strings and helpers for the supplier screens. Palette: ink #1C1917, olive #5A7D5A,
// amber #B45309, border #E5E0DB. Primary buttons stay ink when disabled (reduced opacity, never grey).

const BUTTON_BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-5 py-2.5 text-sm font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export const BTN_PRIMARY = `${BUTTON_BASE} border-[#1C1917] bg-[#1C1917] text-white hover:bg-[#292524]`;
export const BTN_SECONDARY = `${BUTTON_BASE} border-[#E5E0DB] bg-white text-[#1C1917] hover:bg-[#FAFAF9]`;
export const BTN_DANGER = `${BUTTON_BASE} border-red-300 bg-white text-red-800 hover:bg-red-50`;

export const INPUT = controlClass('input');
export const LABEL = 'block text-sm font-medium text-[#1C1917]';
export const HINT = 'mt-1 text-xs text-[#57534E]';

export function formatDate(value: string, withTime = true) {
  return new Intl.DateTimeFormat('en-GB', withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(new Date(value));
}
