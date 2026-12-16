// Plain-language status text for applications, shared by the applicant-facing screens.

export const PENDING_NOU_MESSAGE =
  'Reviewed by HEVACRAZ. Waiting for final approval from the National Ozone Unit.';

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  'under-review': 'Under review',
  'pending-nou': 'Awaiting NOU',
  approved: 'Approved',
  rejected: 'Rejected',
};

export function applicationStatusLabel(status: string): string {
  return APPLICATION_STATUS_LABELS[status] ?? status;
}

/** Who gave the final approval, for places that show an approved record. */
export function approvedByLine(nouDecidedBy?: string | null): string | null {
  return nouDecidedBy ? `Final approval by ${nouDecidedBy}, National Ozone Unit` : null;
}
