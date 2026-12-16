/** Pure parsing helpers for the UNEP OzonAction Gas Card feed. Source: UNEP OzonAction Gas Card / WhatGas. */

export const GASCARD_ENDPOINT =
  'https://services.ozonaction.org/TradeNamesServiceV2/WhatODSSvc.svc/GetGasCardODSList';
export const GASCARD_ATTRIBUTION = 'Source: UNEP OzonAction Gas Card / WhatGas';

export type GasCardComponent = { component: string; percent: number | null };

export interface GasCardItem {
  name: string;
  data: Record<string, unknown>;
}

export interface GasCardRecord {
  name: string;
  ashraeCode: string | null;
  chemicalType: string | null;
  casCode: string | null;
  components: GasCardComponent[];
  tradeNames: string[];
  hsCode2017: string | null;
  hsCode2022: string | null;
  odp: string | null;
  gwp: string | null;
  kigaliGwp: string | null;
  gwpSource: string | null;
  kigaliGwpSource: string | null;
  safetyClass: string | null;
  toxicityFlammability: string | null;
  dangers: string | null;
  montrealControlled: boolean | null;
  montrealControls: string | null;
  montrealAnnex: string | null;
  mainUsage: string | null;
  temperatureRange: string | null;
  temperatureGlide: string | null;
  logos: string[];
}

/** Trim and collapse whitespace; empty and non-string-ish values become null. */
export function clean(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  return text === '' ? null : text;
}

/** "R-410A", "R410A", " r 410a " all become "R410A". Used for matching only. */
export function normaliseAshrae(value: unknown): string {
  return String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^R(?=\d)/, 'R');
}

/** Display form: "R410A" becomes "R-410A". Anything not shaped like an R-number is returned cleaned. */
export function formatAshrae(value: unknown): string | null {
  const text = clean(value);
  if (!text) return null;
  const match = /^R[\s-]?(\d.*)$/i.exec(text);
  return match ? `R-${match[1].toUpperCase().replace(/\s+/g, '')}` : text;
}

export function normaliseCas(value: unknown): string {
  return String(value ?? '').replace(/[^0-9/-]/g, '');
}

/** "HFC-32 [50,0]/HFC-125 [50,0]" becomes [{HFC-32, 50}, {HFC-125, 50}]. Comma decimals are accepted. */
export function parseComponents(value: unknown): GasCardComponent[] {
  const text = clean(value);
  if (!text) return [];
  return text
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = /^(.*?)\s*\[\s*([0-9]+(?:[.,][0-9]+)?)\s*(?:%|\])?.*$/.exec(part);
      if (!match) return { component: part, percent: null };
      return { component: match[1].trim(), percent: Number(match[2].replace(',', '.')) };
    });
}

export function parseTradeNames(value: unknown): string[] {
  const text = clean(value);
  if (!text) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of text.split(' / ').flatMap((n) => n.split(/\s\/\s|;/))) {
    const trimmed = name.trim();
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      out.push(trimmed);
    }
  }
  return out;
}

/** "A1 - Lower Toxicity and No Flammability" becomes "A1". Unrecognised text gives null. */
export function parseSafetyClass(value: unknown): string | null {
  const text = clean(value);
  if (!text) return null;
  const match = /^([AB][123]L?)\b/i.exec(text);
  return match ? match[1].toUpperCase() : null;
}

function yesNo(value: unknown): boolean | null {
  const text = clean(value)?.toLowerCase();
  if (text === 'yes') return true;
  if (text === 'no') return false;
  return null;
}

function numberText(value: unknown): string | null {
  const text = clean(value);
  if (text === null) return null;
  return Number.isFinite(Number(text)) ? String(Number(text)) : text;
}

export function parseGasCardItem(item: GasCardItem): GasCardRecord {
  const d = item.data ?? {};
  return {
    name: clean(item.name) ?? '',
    ashraeCode: formatAshrae(d['ASHRAE designation']),
    chemicalType: clean(d['Chemical type']),
    casCode: clean(d['CAS number']),
    components: parseComponents(d['Components [and % composition]']),
    tradeNames: parseTradeNames(d['Common trade names']),
    hsCode2017: clean(d['2017 HS code']),
    hsCode2022: clean(d['2022 HS code']),
    odp: numberText(d['Ozone depleting potential']),
    gwp: numberText(d['Global warming potential']),
    kigaliGwp: numberText(d['Kigali Amendment Global Warming Potential']),
    gwpSource: clean(d['GWP Source']),
    kigaliGwpSource: clean(d['Kigali GWP Source']),
    safetyClass: parseSafetyClass(d['Toxicity and Flammability Class']),
    toxicityFlammability: clean(d['Toxicity and Flammability Class']),
    dangers: clean(d['Dangers']),
    montrealControlled: yesNo(d['Controlled Under Montreal Protocol (MP)']),
    montrealControls: clean(d['Montreal Protocol Controls']),
    montrealAnnex: clean(d['Montreal Protocol Annex (for general category)']),
    mainUsage: clean(d['Main usage']),
    temperatureRange: clean(d['Temperature Range']),
    temperatureGlide: clean(d['Temperature Glid']),
    logos: Array.isArray(d.logos) ? d.logos.map((l) => String(l)).filter(Boolean) : [],
  };
}

/** The two halves of "A2L - Lower Toxicity and Lower Flammability". */
export function splitToxicityFlammability(value: string | null): { toxicity: string | null; flammability: string | null } {
  const match = /-\s*(.+?)\s+and\s+(.+)$/i.exec(value ?? '');
  return match ? { toxicity: match[1], flammability: match[2] } : { toxicity: null, flammability: null };
}
