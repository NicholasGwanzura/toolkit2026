// Pure rules for the supplier reorder flow and reorder tracking: CO2-equivalent, quota warnings,
// safety group wording, matching a stored gas code to a WhatGas record, and the approval stages.

import { gasFamily } from '@/lib/supplier-gases';

/** A GWP as WhatGas stores it ("2088", "1,430", "<1") to a number, or null when it is not a plain figure. */
export function parseGwp(gwp: string | number | null | undefined): number | null {
  if (typeof gwp === 'number') return Number.isFinite(gwp) ? gwp : null;
  if (!gwp) return null;
  const cleaned = gwp.replace(/,/g, '').trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
}

/** Tonnes of CO2 equivalent for a quantity: kg x GWP / 1000. Null when the GWP is not numeric. */
export function co2eTonnes(quantityKg: number, gwp: string | number | null | undefined): number | null {
  const value = parseGwp(gwp);
  if (value === null || !Number.isFinite(quantityKg) || quantityKg <= 0) return null;
  return Math.round(((quantityKg * value) / 1000) * 100) / 100;
}

export interface ReorderQuotaCheck {
  hasQuota: boolean;
  remainingKg: number | null;
  /** The request is larger than what is left of the annual import quota. */
  exceeds: boolean;
  overByKg: number;
}

/**
 * Remaining import quota against a requested quantity. Only purchases draw on the quota: a return of recovered
 * refrigerant never does. The API accepts a larger request, so this is a warning and never blocks.
 */
export function reorderQuotaCheck(input: {
  quantityKg: number;
  quotaKg: number | null | undefined;
  salesKg: number;
  reorderType: 'purchase' | 'recovery';
}): ReorderQuotaCheck {
  const quota = typeof input.quotaKg === 'number' && Number.isFinite(input.quotaKg) && input.quotaKg > 0 ? input.quotaKg : null;
  if (quota === null) return { hasQuota: false, remainingKg: null, exceeds: false, overByKg: 0 };
  const remainingKg = Math.max(0, quota - (Number.isFinite(input.salesKg) ? input.salesKg : 0));
  const qty = Number.isFinite(input.quantityKg) ? input.quantityKg : 0;
  const exceeds = input.reorderType === 'purchase' && qty > remainingKg;
  return { hasQuota: true, remainingKg, exceeds, overByKg: exceeds ? Math.round((qty - remainingKg) * 1000) / 1000 : 0 };
}

const SAFETY_MEANING: Record<string, string> = {
  A1: 'Low toxicity, non-flammable.',
  A2L: 'Low toxicity, mildly flammable.',
  A2: 'Low toxicity, flammable.',
  A3: 'Low toxicity, highly flammable.',
  B1: 'Higher toxicity, non-flammable.',
  B2L: 'Higher toxicity, mildly flammable.',
  B2: 'Higher toxicity, flammable.',
  B3: 'Higher toxicity, highly flammable.',
};

/** Plain-English meaning of an ASHRAE safety group, or null when the group is unknown. */
export function safetyGroupMeaning(group: string | null | undefined): string | null {
  if (!group) return null;
  return SAFETY_MEANING[group.trim().toUpperCase()] ?? null;
}

interface GasLike {
  ashraeCode: string | null;
  odsName: string | null;
  chemicalType: string | null;
  isHCFC?: boolean;
  isCtrlMontrealProtocol?: boolean | null;
}

/** HCFCs are being phased out under the Montreal Protocol, so a reorder needs NOU approval and a reason. */
export function isHcfcPhaseOut(gas: Pick<GasLike, 'chemicalType' | 'isHCFC'>): boolean {
  return gas.isHCFC === true || gasFamily(gas.chemicalType) === 'HCFC';
}

const normaliseCode = (value: string | null | undefined) => (value ?? '').toLowerCase().replace(/[\s\-_]/g, '');

/** From search results, the record whose ASHRAE code (else ODS name) is exactly this code. Never a partial match. */
export function matchGasByCode<T extends Pick<GasLike, 'ashraeCode' | 'odsName'>>(results: readonly T[], code: string): T | null {
  const wanted = normaliseCode(code);
  if (!wanted) return null;
  return results.find((r) => normaliseCode(r.ashraeCode) === wanted)
    ?? results.find((r) => normaliseCode(r.odsName) === wanted)
    ?? null;
}

export type StageState = 'done' | 'current' | 'upcoming' | 'rejected';
export interface ReorderStage {
  key: 'submitted' | 'hevacraz' | 'nou' | 'final';
  label: string;
  state: StageState;
  date?: string;
}

/** Submitted, HEVACRAZ, NOU, then Approved or Rejected, each with its date once it has happened. */
export function reorderStages(reorder: {
  status: 'pending_hevacraz' | 'pending_nou' | 'approved' | 'rejected';
  rejectedBy?: 'hevacraz' | 'nou';
  createdAt: string;
  hevacrazReviewedAt?: string;
  nouReviewedAt?: string;
}): ReorderStage[] {
  const rejected = reorder.status === 'rejected';
  const hevacrazRejected = rejected && reorder.rejectedBy === 'hevacraz';
  const nouRejected = rejected && reorder.rejectedBy === 'nou';

  const hevacraz: StageState = hevacrazRejected ? 'rejected' : reorder.status === 'pending_hevacraz' ? 'current' : 'done';
  const nou: StageState = hevacrazRejected ? 'upcoming'
    : nouRejected ? 'rejected'
    : reorder.status === 'pending_nou' ? 'current'
    : reorder.status === 'approved' ? 'done'
    : 'upcoming';
  const rejectedDate = hevacrazRejected ? reorder.hevacrazReviewedAt : nouRejected ? reorder.nouReviewedAt : undefined;

  return [
    { key: 'submitted', label: 'Submitted', state: 'done', date: reorder.createdAt },
    { key: 'hevacraz', label: 'HEVACRAZ', state: hevacraz, date: reorder.hevacrazReviewedAt },
    { key: 'nou', label: 'NOU', state: nou, date: reorder.nouReviewedAt },
    rejected
      ? { key: 'final', label: 'Rejected', state: 'rejected', date: rejectedDate }
      : { key: 'final', label: 'Approved', state: reorder.status === 'approved' ? 'done' : 'upcoming', date: reorder.status === 'approved' ? reorder.nouReviewedAt : undefined },
  ];
}
