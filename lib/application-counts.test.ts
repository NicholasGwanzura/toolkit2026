import { describe, expect, it } from 'vitest';
import { countOpenApplications, sumCounts } from './application-counts';

describe('countOpenApplications', () => {
  const apps = [
    { id: 'a', status: 'submitted' },
    { id: 'b', status: 'under-review' },
    { id: 'c', status: 'submitted' },
    { id: 'd', status: 'approved' },
    { id: 'e', status: 'rejected' },
  ];

  it('separates confirmed applicants (ready for an admin) from unconfirmed ones', () => {
    expect(countOpenApplications(apps, new Set(['c']))).toEqual({ awaitingReview: 2, awaitingEmail: 1 });
  });

  it('ignores finished applications even if their id is in the unconfirmed set', () => {
    expect(countOpenApplications(apps, new Set(['d', 'e']))).toEqual({ awaitingReview: 3, awaitingEmail: 0 });
  });

  it('does not count applications waiting on the National Ozone Unit', () => {
    const withNou = [...apps, { id: 'f', status: 'pending-nou' }];
    expect(countOpenApplications(withNou, new Set(['f']))).toEqual({ awaitingReview: 3, awaitingEmail: 0 });
    expect(countOpenApplications(withNou, new Set())).toEqual({ awaitingReview: 3, awaitingEmail: 0 });
  });

  it('handles an empty list', () => {
    expect(countOpenApplications([], new Set())).toEqual({ awaitingReview: 0, awaitingEmail: 0 });
  });
});

describe('sumCounts', () => {
  it('adds the lanes together', () => {
    const lane = (awaitingReview: number, awaitingEmail: number) => ({ awaitingReview, awaitingEmail });
    const result = sumCounts({ students: lane(1, 0), technicians: lane(2, 1), professionals: lane(0, 2), suppliers: lane(4, 0) });
    expect(result.total).toEqual({ awaitingReview: 7, awaitingEmail: 3 });
  });
});

describe('counts and lists use the same rule', () => {
  // Regression: the tab count excluded unconfirmed applicants while the list included them, so a tab
  // said 0 while Needs Action listed one waiting applicant.
  const apps = [
    { id: 'mildred', status: 'submitted' },
    { id: 'tendai', status: 'under-review' },
    { id: 'old', status: 'approved' },
  ];
  const unconfirmed = new Set(['mildred']);

  it('the Needs Action list has exactly awaitingReview rows and the unconfirmed list has awaitingEmail', async () => {
    const { matchesStatusFilter } = await import('./application-list-query');
    const listed = (filter: Parameters<typeof matchesStatusFilter>[0]) =>
      apps.filter((a) => matchesStatusFilter(filter, a.status, unconfirmed.has(a.id))).map((a) => a.id);
    const counts = countOpenApplications(apps, unconfirmed);
    expect(listed('open')).toHaveLength(counts.awaitingReview);
    expect(listed('awaiting-email')).toHaveLength(counts.awaitingEmail);
    expect(listed('open')).toEqual(['tendai']);
    expect(listed('awaiting-email')).toEqual(['mildred']);
  });

  it('an unconfirmed applicant is never in Needs Action', async () => {
    const { matchesStatusFilter } = await import('./application-list-query');
    expect(matchesStatusFilter('open', 'submitted', true)).toBe(false);
    expect(matchesStatusFilter('all', 'submitted', true)).toBe(true);
  });
});
