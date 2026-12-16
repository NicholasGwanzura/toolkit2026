// Pure rules for the shared admin review modal (components/admin/ReviewModal.tsx).

export const MIN_REASON_LENGTH = 5;
export const MAX_REASON_LENGTH = 2000;

export type ReviewStep = 0 | 1 | 2;

/** Step 2 (Checks) may continue only when every check is ticked. No checks means nothing to tick. */
export function allChecksTicked(checkIds: readonly string[], ticked: ReadonlySet<string>): boolean {
  return checkIds.every((id) => ticked.has(id));
}

export function isReasonValid(reason: string): boolean {
  const trimmed = reason.trim();
  return trimmed.length >= MIN_REASON_LENGTH && trimmed.length <= MAX_REASON_LENGTH;
}

/** Whether the Next / confirm button should be enabled on the given step. */
export function canProceed(
  step: ReviewStep,
  input: { checkIds: readonly string[]; ticked: ReadonlySet<string>; choice: string | null; reason: string },
): boolean {
  if (step === 0) return true;
  if (step === 1) return allChecksTicked(input.checkIds, input.ticked);
  return input.choice !== null && isReasonValid(input.reason);
}

/** Validates an optional `reason` from a request body. Returns the trimmed value, or an error message. */
export function parseReason(value: unknown): { reason?: string; error?: string } {
  if (value === undefined || value === null || value === '') return {};
  if (typeof value !== 'string') return { error: 'Reason must be text.' };
  const reason = value.trim();
  if (reason.length > MAX_REASON_LENGTH) return { error: `Reason must be ${MAX_REASON_LENGTH} characters or fewer.` };
  return reason ? { reason } : {};
}

export function reasonLabelFor(choice: 'approve' | 'reject'): string {
  return choice === 'approve' ? 'Reason For Approving' : 'Reason For Rejecting';
}
