// Small field calculations for the sizing tool's superheat and leak-rate tabs.

export type RangeStatus = 'low' | 'optimal' | 'high' | 'check';

/** Superheat (K) against the usual 5 to 12 K working band. null means the pressure was outside the table. */
export function superheatStatus(superheatK: number | null): RangeStatus {
  if (superheatK === null) return 'check';
  return superheatK < 5 ? 'low' : superheatK > 12 ? 'high' : 'optimal';
}

/** Subcooling (K) against the usual 3 to 10 K working band. */
export function subcoolingStatus(subcoolingK: number | null): RangeStatus {
  if (subcoolingK === null) return 'check';
  return subcoolingK < 3 ? 'low' : subcoolingK > 10 ? 'high' : 'optimal';
}

/** Superheat: suction line temperature minus the saturation temperature at suction pressure. */
export function superheatK(suctionTempC: number, saturationTempC: number | null): number | null {
  return saturationTempC === null ? null : Number((suctionTempC - saturationTempC).toFixed(1));
}

/** Subcooling: saturation temperature at liquid pressure minus the liquid line temperature. */
export function subcoolingK(liquidTempC: number, saturationTempC: number | null): number | null {
  return saturationTempC === null ? null : Number((saturationTempC - liquidTempC).toFixed(1));
}

/** Tonnes of CO2-equivalent from a leak in kg of refrigerant. */
export function leakCo2eqTonnes(leakKg: number, gwp: number): number {
  return Number(((leakKg * gwp) / 1000).toFixed(2));
}
