// The review queue on the admin dashboard. Pure: turns raw counts into ordered items.
//
// Email delivery problems are NOT a review task: they are a system health signal and are reported
// separately (see `emailHealth`), so they never inflate the review total or the sidebar badges.

export interface ActionCounts {
  applications: number;
  applicationsAwaitingEmail: number;
  emailProblems: number;
  cocRequests: number;
  certificateApprovals: number;
  certificatesToIssue: number;
  courseApprovals: number;
  trainingApprovals: number;
  reorderReviews: number;
  supplierCompliance: number;
  openAccidents: number;
  rewardRequests: number;
}

/** Keys that are review tasks. Email problems are deliberately not one of them. */
export type ReviewKey = Exclude<keyof ActionCounts, 'emailProblems' | 'applicationsAwaitingEmail'> | 'applications';

export interface ActionItem {
  key: ReviewKey;
  count: number;
  label: string;
  hint?: string;
  href: string;
}

export interface EmailHealth {
  problems: number;
  href: string;
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/**
 * Items with something waiting, most urgent first: safety and compliance, then approvals that block
 * a person, then the rest. Empty when there is nothing to do.
 */
export function buildActionQueue(counts: ActionCounts): ActionItem[] {
  const items: ActionItem[] = [
    { key: 'openAccidents', count: counts.openAccidents, label: plural(counts.openAccidents, 'Accident report still open', 'Accident reports still open'), href: '/admin/accidents' },
    { key: 'supplierCompliance', count: counts.supplierCompliance, label: plural(counts.supplierCompliance, 'Supplier compliance certificate to review', 'Supplier compliance certificates to review'), href: '/admin/supplier-compliance' },
    { key: 'cocRequests', count: counts.cocRequests, label: plural(counts.cocRequests, 'CoC request to review', 'CoC requests to review'), href: '/admin/coc-requests' },
    {
      key: 'applications',
      count: counts.applications,
      label: plural(counts.applications, 'Registration application to review', 'Registration applications to review'),
      hint: counts.applicationsAwaitingEmail > 0 ? `${counts.applicationsAwaitingEmail} more waiting for the applicant to confirm their email` : undefined,
      href: '/admin/applications',
    },
    { key: 'reorderReviews', count: counts.reorderReviews, label: plural(counts.reorderReviews, 'Refrigerant reorder to review', 'Refrigerant reorders to review'), href: '/suppliers/approvals' },
    { key: 'certificateApprovals', count: counts.certificateApprovals, label: plural(counts.certificateApprovals, 'Certificate request to approve', 'Certificate requests to approve'), href: '/certifications' },
    { key: 'certificatesToIssue', count: counts.certificatesToIssue, label: plural(counts.certificatesToIssue, 'Approved certificate to issue', 'Approved certificates to issue'), href: '/certifications' },
    { key: 'courseApprovals', count: counts.courseApprovals, label: plural(counts.courseApprovals, 'Course awaiting approval', 'Courses awaiting approval'), href: '/learn/approvals' },
    { key: 'trainingApprovals', count: counts.trainingApprovals, label: plural(counts.trainingApprovals, 'Training awaiting approval', 'Trainings awaiting approval'), href: '/admin/trainings' },
    { key: 'rewardRequests', count: counts.rewardRequests, label: plural(counts.rewardRequests, 'Reward request to fulfil', 'Reward requests to fulfil'), href: '/rewards' },
  ];
  return items.filter((item) => item.count > 0);
}

/** Total review tasks. Never includes email problems, which are not review tasks. */
export function totalWaiting(items: ActionItem[]): number {
  return items.reduce((sum, item) => sum + item.count, 0);
}

/** Delivery problems in the email log, reported on their own as a system health figure. */
export function emailHealth(counts: Pick<ActionCounts, 'emailProblems'>): EmailHealth {
  return { problems: counts.emailProblems, href: '/admin/email-log' };
}
