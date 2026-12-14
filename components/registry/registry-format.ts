import { daysUntilExpiry, expiryState, harareDate } from '@/lib/verification-status';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2027-12-12" -> "12 Dec 2027". Unreadable or empty dates show a dash. */
export function formatDate(value: string | null | undefined): string {
  const ymd = harareDate(value);
  if (!ymd) return '—';
  const [y, m, d] = ymd.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Text colour for an expiry date: red when expired, amber inside 60 days, ink otherwise. */
export function expiryTone(value: string | null | undefined): string {
  if (expiryState(value) === 'expired') return 'text-red-700';
  const days = daysUntilExpiry(value);
  if (days !== null && days < 60) return 'text-[#B45309]';
  return 'text-[#1C1917]';
}

export function capitalise(value: string | null | undefined): string {
  if (!value) return '—';
  const s = value.replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
