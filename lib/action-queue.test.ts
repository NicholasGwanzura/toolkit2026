import { describe, expect, it } from 'vitest';
import { buildActionQueue, emailHealth, totalWaiting, type ActionCounts } from './action-queue';

const zero: ActionCounts = {
  applications: 0, applicationsAwaitingEmail: 0, emailProblems: 0, cocRequests: 0, certificateApprovals: 0, certificatesToIssue: 0,
  courseApprovals: 0, trainingApprovals: 0, reorderReviews: 0, supplierCompliance: 0, openAccidents: 0, rewardRequests: 0,
};

describe('buildActionQueue', () => {
  it('is empty when nothing is waiting', () => {
    expect(buildActionQueue(zero)).toEqual([]);
    expect(totalWaiting([])).toBe(0);
  });

  it('lists only what is waiting, with the right links, most urgent first', () => {
    const items = buildActionQueue({ ...zero, courseApprovals: 1, cocRequests: 3, applications: 2, openAccidents: 1 });
    expect(items.map((item) => item.key)).toEqual(['openAccidents', 'cocRequests', 'applications', 'courseApprovals']);
    expect(items[2]).toMatchObject({ count: 2, href: '/admin/applications', label: 'Registration applications to review' });
    expect(items[3]).toMatchObject({ count: 1, label: 'Course awaiting approval', href: '/learn/approvals' });
    expect(totalWaiting(items)).toBe(7);
  });

  it('puts safety and compliance ahead of routine approvals', () => {
    const keys = buildActionQueue({ ...zero, rewardRequests: 5, reorderReviews: 5, supplierCompliance: 1, openAccidents: 1 }).map((item) => item.key);
    expect(keys).toEqual(['openAccidents', 'supplierCompliance', 'reorderReviews', 'rewardRequests']);
  });

  it('mentions applicants who still have to confirm their email', () => {
    const [item] = buildActionQueue({ ...zero, applications: 1, applicationsAwaitingEmail: 4 });
    expect(item.label).toBe('Registration application to review');
    expect(item.hint).toBe('4 more waiting for the applicant to confirm their email');
  });

  it('does not list applications that are only waiting on the applicant', () => {
    expect(buildActionQueue({ ...zero, applicationsAwaitingEmail: 4 })).toEqual([]);
  });

  it('separates approving certificates from issuing them', () => {
    const items = buildActionQueue({ ...zero, certificateApprovals: 2, certificatesToIssue: 1 });
    expect(items.map((item) => item.label)).toEqual(['Certificate requests to approve', 'Approved certificate to issue']);
  });

  it('sends supplier compliance reviews to the review page', () => {
    expect(buildActionQueue({ ...zero, supplierCompliance: 2 })[0].href).toBe('/admin/supplier-compliance');
  });

  it('sends reorder reviews to the screen where both stages are listed', () => {
    expect(buildActionQueue({ ...zero, reorderReviews: 3 })[0].href).toBe('/suppliers/approvals');
  });
});

describe('email delivery problems', () => {
  it('are not a review task: never listed and never counted in the total', () => {
    const items = buildActionQueue({ ...zero, emailProblems: 199, openAccidents: 1 });
    expect(items.map((item) => item.key)).toEqual(['openAccidents']);
    expect(totalWaiting(items)).toBe(1);
    expect(buildActionQueue({ ...zero, emailProblems: 4 })).toEqual([]);
  });

  it('are reported separately as system health, pointing at the email log', () => {
    expect(emailHealth({ emailProblems: 199 })).toEqual({ problems: 199, href: '/admin/email-log' });
  });
});
