import { STATUS_LABEL, isEmailStatus, isProblem } from '@/lib/email-status';
import { formatDay } from '@/lib/format-date';

export interface LastEmail {
  status: string;
  sentAt: string;
}

/** One line about how the last confirmation email went, e.g. "Last email bounced 28 Oct 2026". */
export function lastEmailNote(email: LastEmail | undefined): { text: string; problem: boolean } | null {
  if (!email) return null;
  const when = formatDay(email.sentAt);
  if (!isEmailStatus(email.status)) return { text: `Last email sent ${when}`, problem: false };
  const problem = isProblem(email.status);
  const label = STATUS_LABEL[email.status].toLowerCase();
  const text =
    email.status === 'bounced' ? `Last email bounced ${when}`
    : email.status === 'failed' ? `Last email failed to send ${when}`
    : email.status === 'complained' ? `Last email was marked as spam ${when}`
    : `Last email ${label} ${when}`;
  return { text, problem };
}
