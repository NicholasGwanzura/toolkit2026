// Decision rules for reviewing an application. Pure, so the same checks apply to every role.

export type ReviewAction = 'approve' | 'reject' | 'recommend';

/** Waiting on someone: HEVACRAZ (submitted, under-review) or the National Ozone Unit (pending-nou). */
export const PENDING_NOU = 'pending-nou';
export const PRE_NOU_STATUSES: string[] = ['submitted', 'under-review'];
export const OPEN_STATUSES: string[] = [...PRE_NOU_STATUSES, PENDING_NOU];

/**
 * Returns a message explaining why the review cannot go ahead, or null when it can.
 * - Only open applications (submitted, under review or awaiting the National Ozone Unit) can be decided; a finished one cannot be
 *   approved or rejected again.
 * - An application whose email is still unconfirmed cannot be approved. It can be rejected, so an
 *   admin can clear out a fake or abandoned one.
 */
export function checkDecisionAllowed(input: {
  status: string;
  action: ReviewAction;
  emailUnconfirmed: boolean;
}): string | null {
  if (!OPEN_STATUSES.includes(input.status)) {
    return `A ${input.status} application cannot be ${input.action === 'approve' ? 'approved' : input.action === 'recommend' ? 'recommended' : 'rejected'}.`;
  }
  if ((input.action === 'approve' || input.action === 'recommend') && input.emailUnconfirmed) {
    return 'The applicant has not confirmed their email address yet. Ask them to use the link in their confirmation email, or reject the application.';
  }
  return null;
}
