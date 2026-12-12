// A national certificate is only issued to a technician who is active and in date. Used by the
// profile page (to disable the buttons) and by the send route (which enforces it).

export function certificateBlockedReason(
  technician: { status: string; expiryDate?: string | null },
  now: Date = new Date(),
): string | null {
  if (technician.status !== 'active') {
    return `Certificates can only be issued to active technicians. This technician is ${technician.status}.`;
  }
  // The registration stays valid through the whole of its expiry date.
  const today = now.toISOString().slice(0, 10);
  if (technician.expiryDate && technician.expiryDate.slice(0, 10) < today) {
    return `This technician's registration expired on ${technician.expiryDate.slice(0, 10)}. Renew it before issuing a certificate.`;
  }
  return null;
}
