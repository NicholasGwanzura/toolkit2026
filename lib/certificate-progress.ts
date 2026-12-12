// Where a learner's certificate stands after they pass an exam.

import type { TrainerCertificateRequest } from '@/types/index';

export function certificateProgress(
  submission: { id: string },
  requests: Array<Pick<TrainerCertificateRequest, 'examSubmissionId' | 'status'>>,
): string {
  const matches = requests.filter((r) => r.examSubmissionId === submission.id);
  if (matches.some((r) => r.status === 'admin-approved' || r.status === 'issued')) return 'Certificate issued';
  if (matches.some((r) => r.status === 'submitted-for-admin-approval')) return 'Certificate: waiting for HEVACRAZ';
  if (matches.some((r) => r.status === 'rejected')) return 'Certificate request not approved. Ask your trainer.';
  return 'Certificate: waiting for your trainer';
}
