import type { CocRequestStatus, TrainerCertificateRequest } from '@/types/index';

/** How long a course certificate lasts. The public verification lookup and every screen use this one rule. */
export const CERTIFICATE_VALID_YEARS = 2;

export function certificateExpiry(issuedAt: string | Date): Date {
  const expiry = new Date(issuedAt);
  expiry.setFullYear(expiry.getFullYear() + CERTIFICATE_VALID_YEARS);
  return expiry;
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
