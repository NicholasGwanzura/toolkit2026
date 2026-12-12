// A national certificate is only issued to a technician who is active and in date. Used by the
// profile page (to disable the buttons) and by the send route (which enforces it).

import { harareDate, expiryState } from '@/lib/verification-status';

export function certificateBlockedReason(
  technician: { status: string; expiryDate?: string | null },
  now: Date = new Date(),
): string | null {
  if (technician.status !== 'active') {
    return `Certificates can only be issued to active technicians. This technician is ${technician.status}.`;
  }
  // The registration stays valid through the whole of its expiry date (Zimbabwe time).
  const state = expiryState(technician.expiryDate, now);
  if (state === 'expired') {
    return `This technician's registration expired on ${harareDate(technician.expiryDate)}. Renew it before issuing a certificate.`;
  }
  if (state === 'none') {
    return 'This technician has no registration expiry date on record, so a certificate cannot be issued.';
  }
  return null;
}
