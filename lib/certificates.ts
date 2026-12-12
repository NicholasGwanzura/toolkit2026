import type { CocRequestStatus, TrainerCertificateRequest } from '@/types/index';

/** How long a course certificate lasts. Applied once, when it is issued; the result is then stored. */
export const CERTIFICATE_VALID_YEARS = 2;

/**
 * Expiry for a certificate issued at `issuedAt`: the same UTC day and time, CERTIFICATE_VALID_YEARS later.
 * 29 February moves to 28 February when the target year has no leap day. Computed from UTC parts, so the
 * server's own timezone never changes the answer.
 */
export function certificateExpiry(issuedAt: string | Date): Date {
  const issued = new Date(issuedAt);
  const year = issued.getUTCFullYear() + CERTIFICATE_VALID_YEARS;
  const month = issued.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(issued.getUTCDate(), lastDay);
  return new Date(Date.UTC(year, month, day, issued.getUTCHours(), issued.getUTCMinutes(), issued.getUTCSeconds(), issued.getUTCMilliseconds()));
}

/** The stored expiry when there is one (so a later change to the rule cannot move an old certificate), else the rule. */
export function storedCertificateExpiry(row: { issuedAt: string | Date; expiresAt?: string | Date | null }): Date {
  return row.expiresAt ? new Date(row.expiresAt) : certificateExpiry(row.issuedAt);
}

/** A COC request is only a certificate once approved, so its status is always shown in these words. */
export const COC_STATUS_DISPLAY: Record<CocRequestStatus, { label: string; style: string }> = {
  submitted: { label: 'Awaiting review', style: 'bg-amber-50 text-amber-800' },
  approved: { label: 'Approved', style: 'bg-emerald-50 text-emerald-800' },
  rejected: { label: 'Not approved', style: 'bg-red-50 text-red-800' },
};

export interface PendingCertificate {
  examSubmissionId: string;
  courseTitle: string;
  score?: number;
  next: string;
}

interface PassedExam {
  id: string;
  courseId: string;
  courseTitle: string;
  status: string;
  passed?: boolean | null;
  score?: number;
}

/** Exams a learner has passed that have not become a certificate yet, with what happens next. */
export function passedAwaitingCertificate(
  exams: PassedExam[],
  requests: Array<Pick<TrainerCertificateRequest, 'examSubmissionId' | 'courseTitle' | 'status'>>,
): PendingCertificate[] {
  const seen = new Set<string>();
  const pending: PendingCertificate[] = [];
  for (const exam of exams) {
    if (exam.status !== 'graded' || !exam.passed || seen.has(exam.courseId)) continue;
    seen.add(exam.courseId);
    const matching = requests.filter(
      (request) => request.examSubmissionId === exam.id || request.courseTitle === exam.courseTitle,
    );
    if (matching.some((request) => request.status === 'issued')) continue;
    const next = matching.some((request) => request.status === 'admin-approved')
      ? 'Approved by the administrator, waiting to be issued.'
      : matching.some((request) => request.status === 'submitted-for-admin-approval')
        ? 'Your trainer has requested it. Waiting for administrator approval.'
        : matching.some((request) => request.status === 'rejected')
          ? 'The certificate request was not approved. Speak to your trainer.'
          : 'Waiting for your trainer to request the certificate.';
    pending.push({ examSubmissionId: exam.id, courseTitle: exam.courseTitle, score: exam.score, next });
  }
  return pending;
}
