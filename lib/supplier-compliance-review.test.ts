import { describe, expect, it } from 'vitest';
import { cleanRejectionReason, complianceCounts, isPendingCompliance, matchesComplianceFilter } from './supplier-compliance-review';

describe('supplier compliance review helpers', () => {
  it('treats submitted and under-review as pending', () => {
    expect(isPendingCompliance('submitted')).toBe(true);
    expect(isPendingCompliance('under-review')).toBe(true);
    expect(isPendingCompliance('approved')).toBe(false);
    expect(isPendingCompliance('draft')).toBe(false);
  });
  it('filters by tab', () => {
    expect(matchesComplianceFilter('submitted', 'pending')).toBe(true);
    expect(matchesComplianceFilter('rejected', 'pending')).toBe(false);
    expect(matchesComplianceFilter('rejected', 'rejected')).toBe(true);
    expect(matchesComplianceFilter('draft', 'all')).toBe(true);
  });
  it('counts each tab', () => {
    const rows = [{ status: 'submitted' }, { status: 'under-review' }, { status: 'approved' }, { status: 'rejected' }, { status: 'rejected' }] as const;
    expect(complianceCounts(rows)).toEqual({ pending: 2, approved: 1, rejected: 2, all: 5 });
  });
  it('requires a real rejection reason', () => {
    expect(cleanRejectionReason(undefined)).toBeNull();
    expect(cleanRejectionReason('   ')).toBeNull();
    expect(cleanRejectionReason(42)).toBeNull();
    expect(cleanRejectionReason('  Wrong month  ')).toBe('Wrong month');
    expect(cleanRejectionReason('x'.repeat(2000))).toHaveLength(1000);
  });
});
