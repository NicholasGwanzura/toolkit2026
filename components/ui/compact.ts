// One height for every small control that sits in a row: row actions (Details, PDF, Edit, View),
// status badges and count chips. They line up wherever they appear together. No 'use client'.

/** Row-level secondary button: outlined, 28px tall. */
export const COMPACT_BUTTON =
  'inline-flex h-7 shrink-0 items-center justify-center gap-1.5 border border-[#E5E0DB] bg-white px-2.5 ' +
  'text-xs font-semibold leading-none text-[#44403C] transition-colors hover:border-[#1C1917] hover:bg-[#F7F4EF] ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

/** Icon size for icons inside COMPACT_BUTTON. */
export const COMPACT_ICON = 'h-3.5 w-3.5';

/** Size for status badges and chips: same 28px height as COMPACT_BUTTON. Colours come from the caller. */
export const BADGE_SIZE = 'inline-flex h-7 shrink-0 items-center border px-2 text-xs font-semibold leading-none';

/** Row-level primary action (e.g. Review): filled ink, same 28px height as COMPACT_BUTTON. */
export const COMPACT_PRIMARY =
  'inline-flex h-7 shrink-0 items-center justify-center gap-1.5 border border-[#1C1917] bg-[#1C1917] px-2.5 ' +
  'text-xs font-semibold leading-none text-white transition-colors hover:bg-[#292524] ' +
  'disabled:cursor-not-allowed disabled:opacity-50';
