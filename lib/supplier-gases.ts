// The refrigerants a Zimbabwean supplier is most likely to stock, in the order the registration
// form shows them. Their details (type, use, GWP, safety group) come from the WhatGas registry.
export const COMMON_SUPPLIER_GASES = [
  'R-22', 'R-134a', 'R-404A', 'R-407C', 'R-410A', 'R-507A', 'R-32',
  'R-1234yf', 'R-290', 'R-600a', 'R-717', 'R-744',
] as const;

export type GasFamily = 'HCFC' | 'HFC' | 'HFO' | 'Natural' | 'Other';

/** Groups a WhatGas chemical type into the families suppliers and the NOU talk about. */
export function gasFamily(chemicalType: string | null | undefined): GasFamily {
  const t = (chemicalType ?? '').toLowerCase();
  if (!t) return 'Other';
  if (t === 'natural') return 'Natural';
  if (t === 'hfo') return 'HFO';
  if (t.includes('hydrochlorofluorocarbon') || t.includes('hcfc')) return 'HCFC';
  if (t.includes('hydrofluoroolefin') && !t.includes('blend')) return 'HFO';
  if (t.includes('hydrofluorocarbon') || t.includes('hfc')) return 'HFC';
  if (t.includes('hydrocarbon') || t.includes('inorganic')) return 'Natural';
  return 'Other';
}

export const GAS_FAMILY_ORDER: GasFamily[] = ['HCFC', 'HFC', 'HFO', 'Natural', 'Other'];

export interface CommonGas {
  id: number;
  code: string;
  name: string | null;
  chemicalType: string | null;
  family: GasFamily;
  uses: string[];
  gwp: string | null;
  safetyGroup: string | null;
}
