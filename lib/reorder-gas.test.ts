import { describe, expect, it } from 'vitest';
import { co2eTonnes, isHcfcPhaseOut, matchGasByCode, parseGwp, reorderQuotaCheck, reorderStages, safetyGroupMeaning } from './reorder-gas';

describe('co2eTonnes', () => {
  it('is kg x GWP / 1000', () => {
    expect(co2eTonnes(50, '2088')).toBe(104.4);
    expect(co2eTonnes(10, '1,430')).toBe(14.3);
  });
  it('is null when the GWP is not a plain number or the quantity is not positive', () => {
    expect(co2eTonnes(50, '<1')).toBeNull();
    expect(co2eTonnes(50, null)).toBeNull();
    expect(co2eTonnes(0, '675')).toBeNull();
    expect(parseGwp('N/A')).toBeNull();
  });
});

describe('reorderQuotaCheck', () => {
  it('warns when a purchase is above what is left', () => {
    const r = reorderQuotaCheck({ quantityKg: 800, quotaKg: 1000, salesKg: 400, reorderType: 'purchase' });
    expect(r).toMatchObject({ hasQuota: true, remainingKg: 600, exceeds: true, overByKg: 200 });
  });
  it('does not warn within the quota, for returns, or with no quota', () => {
    expect(reorderQuotaCheck({ quantityKg: 500, quotaKg: 1000, salesKg: 400, reorderType: 'purchase' }).exceeds).toBe(false);
    expect(reorderQuotaCheck({ quantityKg: 5000, quotaKg: 1000, salesKg: 0, reorderType: 'recovery' }).exceeds).toBe(false);
    expect(reorderQuotaCheck({ quantityKg: 5000, quotaKg: null, salesKg: 0, reorderType: 'purchase' })).toMatchObject({ hasQuota: false, exceeds: false });
  });
});

describe('safetyGroupMeaning', () => {
  it('explains the groups in plain English', () => {
    expect(safetyGroupMeaning('A1')).toMatch(/non-flammable/);
    expect(safetyGroupMeaning('A2L')).toMatch(/mildly flammable/);
    expect(safetyGroupMeaning('a3')).toMatch(/highly flammable/);
    expect(safetyGroupMeaning('B1')).toMatch(/higher toxicity/i);
    expect(safetyGroupMeaning('Z9')).toBeNull();
    expect(safetyGroupMeaning(null)).toBeNull();
  });
});

describe('matchGasByCode', () => {
  const results = [
    { id: 1, ashraeCode: 'R-410A', odsName: 'Blend' },
    { id: 2, ashraeCode: 'R-410B', odsName: null },
    { id: 3, ashraeCode: 'R-22', odsName: 'HCFC-22' },
  ];
  it('takes only an exact code match', () => {
    expect(matchGasByCode(results, 'R-410A')?.id).toBe(1);
    expect(matchGasByCode(results, 'r410a')?.id).toBe(1);
    expect(matchGasByCode(results, 'R-41')).toBeNull();
  });
  it('falls back to the ODS name', () => {
    expect(matchGasByCode(results, 'HCFC-22')?.id).toBe(3);
  });
});

describe('isHcfcPhaseOut', () => {
  it('flags HCFCs', () => {
    expect(isHcfcPhaseOut({ chemicalType: 'Hydrochlorofluorocarbon', isHCFC: false })).toBe(true);
    expect(isHcfcPhaseOut({ chemicalType: 'HFC', isHCFC: true })).toBe(true);
    expect(isHcfcPhaseOut({ chemicalType: 'HFC', isHCFC: false })).toBe(false);
  });
});

describe('reorderStages', () => {
  const base = { createdAt: '2026-12-01T08:00:00Z' };
  it('marks the pending stage current', () => {
    const s = reorderStages({ ...base, status: 'pending_nou', hevacrazReviewedAt: '2026-12-02T08:00:00Z' });
    expect(s.map((x) => x.state)).toEqual(['done', 'done', 'current', 'upcoming']);
  });
  it('ends at Rejected on the stage that rejected', () => {
    const s = reorderStages({ ...base, status: 'rejected', rejectedBy: 'hevacraz', hevacrazReviewedAt: '2026-12-02T08:00:00Z' });
    expect(s.map((x) => x.state)).toEqual(['done', 'rejected', 'upcoming', 'rejected']);
    expect(s[3]).toMatchObject({ label: 'Rejected', date: '2026-12-02T08:00:00Z' });
  });
  it('completes when approved', () => {
    const s = reorderStages({ ...base, status: 'approved', hevacrazReviewedAt: 'a', nouReviewedAt: 'b' });
    expect(s.map((x) => x.state)).toEqual(['done', 'done', 'done', 'done']);
    expect(s[3].label).toBe('Approved');
  });
});
