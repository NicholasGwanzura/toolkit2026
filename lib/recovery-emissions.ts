// Emissions avoided by recovering refrigerant instead of venting it. Pure, for testing.

export interface RecoveryRow {
  refrigerant: string;
  kg: number;
  /** Global warming potential stored with the log entry, when there was one. */
  gwp: number | null;
}

/**
 * Tonnes of CO2 equivalent kept out of the atmosphere: kilograms recovered times the gas's global
 * warming potential, divided by 1000. A gas with no known potential adds nothing rather than a guess,
 * so show `unknownGwpGases` next to the total.
 */
export function emissionsAvoidedTonnes(rows: RecoveryRow[], lookupGwp: (refrigerant: string) => number | undefined): number {
  const kgCo2e = rows.reduce((sum, row) => {
    const gwp = row.gwp !== null && Number.isFinite(row.gwp) && row.gwp > 0 ? row.gwp : lookupGwp(row.refrigerant) ?? 0;
    return sum + (Number.isFinite(row.kg) ? row.kg * gwp : 0);
  }, 0);
  return Math.round(kgCo2e / 100) / 10; // tonnes, one decimal place
}

export function totalKg(rows: RecoveryRow[]): number {
  return Math.round(rows.reduce((sum, row) => sum + (Number.isFinite(row.kg) ? row.kg : 0), 0) * 10) / 10;
}

/** Gases left out of the total because neither the log nor the lookup has a warming potential. */
export function unknownGwpGases(rows: RecoveryRow[], lookupGwp: (refrigerant: string) => number | undefined): Array<{ gas: string; kg: number }> {
  const byGas = new Map<string, number>();
  for (const row of rows) {
    if ((row.gwp !== null && Number.isFinite(row.gwp) && row.gwp > 0) || lookupGwp(row.refrigerant) !== undefined || !(row.kg > 0)) continue;
    byGas.set(row.refrigerant, (byGas.get(row.refrigerant) ?? 0) + row.kg);
  }
  return [...byGas].map(([gas, kg]) => ({ gas, kg: Math.round(kg * 10) / 10 }));
}

/** The catalogue figure wins; the one stored on the log is only used when the catalogue has none. */
export function withCatalogueGwp(rows: RecoveryRow[], lookupGwp: (refrigerant: string) => number | undefined): RecoveryRow[] {
  return rows.map((row) => ({ ...row, gwp: lookupGwp(row.refrigerant) ?? row.gwp }));
}
