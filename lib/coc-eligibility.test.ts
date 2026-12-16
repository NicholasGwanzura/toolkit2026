import { describe, expect, it } from 'vitest';
import { MAX_CHARGE_KG, isCocEligible, sectorLabel, validateCocRequest } from './coc-eligibility';

const valid = { sector: 'commercial', refrigerantCode: 'R-404A', chargeKg: 12, photoCount: 1 };

describe('isCocEligible', () => {
  it('accepts commercial and industrial only', () => {
    expect(isCocEligible('commercial')).toBe(true);
    expect(isCocEligible('industrial')).toBe(true);
    expect(isCocEligible('domestic')).toBe(false);
    expect(isCocEligible(null)).toBe(false);
    expect(isCocEligible(undefined)).toBe(false);
    expect(isCocEligible('Commercial')).toBe(false);
  });
  it('labels unset sectors', () => {
    expect(sectorLabel(null)).toBe('Not set');
    expect(sectorLabel('industrial')).toBe('Industrial');
  });
});

describe('validateCocRequest', () => {
  it('passes a complete request and normalises the charge', () => {
    expect(validateCocRequest({ ...valid, refrigerantCode: ' R-404A ', chargeKg: '12.345' })).toEqual({ ok: true, refrigerantCode: 'R-404A', chargeKg: 12.35 });
  });
  it('refuses a domestic installation', () => {
    const r = validateCocRequest({ ...valid, sector: 'domestic' });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toMatch(/commercial and industrial/);
  });
  it('asks for a sector when none is set', () => {
    const r = validateCocRequest({ ...valid, sector: null });
    expect(!r.ok && r.error).toMatch(/sector/);
  });
  it('requires a refrigerant', () => {
    expect(validateCocRequest({ ...valid, refrigerantCode: '  ' }).ok).toBe(false);
    expect(validateCocRequest({ ...valid, refrigerantCode: undefined }).ok).toBe(false);
  });
  it('requires a charge above zero and within the maximum', () => {
    for (const chargeKg of [0, -1, '', 'abc', NaN, undefined, MAX_CHARGE_KG + 1]) {
      expect(validateCocRequest({ ...valid, chargeKg }).ok, String(chargeKg)).toBe(false);
    }
    expect(validateCocRequest({ ...valid, chargeKg: MAX_CHARGE_KG }).ok).toBe(true);
  });
  it('requires at least one photo', () => {
    const r = validateCocRequest({ ...valid, photoCount: 0 });
    expect(!r.ok && r.error).toMatch(/photo/);
  });
});
