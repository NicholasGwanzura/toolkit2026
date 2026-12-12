// Global warming potential from the synced refrigerant catalogue. Pure, so it can be tested.
// A gas the catalogue has no figure for stays unknown: it is reported, never counted as zero.

export interface CatalogueGwpRow {
  ashraeCode: string | null;
  odsName: string | null;
  gwp: string | null;
}

export interface UnknownGwpGas {
  gas: string;
  kg: number;
}

export type GwpLookup = (gas: string) => number | undefined;

/** "R-134a", "r134A" and "134a" are the same gas; names such as "Propane" are only upper-cased. */
export function gwpKey(name: string): string {
  const compact = name.replace(/[\s_-]+/g, '').toUpperCase();
  return /^R\d/.test(compact) ? compact.slice(1) : compact;
}

/** The catalogue stores GWP as text. Anything that is not a plain number is treated as unknown. */
export function parseGwp(value: string | null | undefined): number | undefined {
  const text = (value ?? '').trim().replace(/,(?=\d{3}\b)/g, '');
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : undefined;
}

export function buildGwpLookup(rows: CatalogueGwpRow[]): GwpLookup {
  const byKey = new Map<string, number>();
  // ASHRAE codes first, so a trade or ODS name can never override a code match.
  for (const field of ['ashraeCode', 'odsName'] as const) {
    for (const row of rows) {
      const gwp = parseGwp(row.gwp);
      const name = row[field];
      if (gwp === undefined || !name) continue;
      const key = gwpKey(name);
      if (key && !byKey.has(key)) byKey.set(key, gwp);
    }
  }
  return (gas) => byKey.get(gwpKey(gas));
}

/** "55 kg of R-999, 3 kg of Mystery" */
export function describeUnknownGwp(unknown: UnknownGwpGas[]): string {
  return unknown.map((item) => `${item.kg.toLocaleString('en-GB')} kg of ${item.gas}`).join(', ');
}
