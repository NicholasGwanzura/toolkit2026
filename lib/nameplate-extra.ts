// Reads the refrigerant figures (charge, GWP, tCO2e), energy efficiency, energy consumption and a few
// other plate values from nameplate text. Pure and conservative: when the text is ambiguous or
// contradicts itself a field is left empty, never guessed.

export type EfficiencyMetric = 'EER' | 'COP' | 'SEER' | 'SCOP' | 'ESEER' | 'IPLV';

export interface EfficiencyReading {
  metric: EfficiencyMetric;
  value: number;
  /** True when worked out from other plate values rather than printed. */
  computed?: boolean;
}

export interface EnergyConsumptionReading {
  value: number;
  unit: 'kWh/year' | 'kWh/24h';
}

export interface PlateExtras {
  chargeKg?: number;
  /** Set when the charge was corrected from what the text said, or taken from somewhere unusual. */
  chargeNote?: string;
  gwp?: number;
  /** 'plate' when printed, 'catalogue' when the plate gave none and the registry or built-in figure was used. */
  gwpSource?: 'plate' | 'catalogue';
  /** The reference GWP for the refrigerant, when the plate figure differs from it by more than 5%. */
  gwpReference?: number;
  gwpNote?: string;
  co2eTonnes?: number;
  co2eSource?: 'read' | 'computed';
  co2eNote?: string;
  efficiency: EfficiencyReading[];
  energyClass?: string;
  energyConsumption?: EnergyConsumptionReading;
  ratedCurrentA?: number;
  frequencyHz?: number;
  psLowBar?: number;
  psHighBar?: number;
  ipRating?: string;
  /** YYYY-MM */
  manufactureDate?: string;
  /** The numbers as printed, so the scanner can look up how well each was read. */
  evidence: Record<string, string | undefined>;
}

/**
 * GWP reference figures for refrigerants common on plates: [AR4, AR5]. Plates quote whichever edition
 * the maker used, so a plate figure that matches either is fine.
 */
const GWP_REFERENCE: Record<string, [number, number]> = {
  R22: [1810, 1760],
  R32: [675, 677],
  R134A: [1430, 1300],
  R404A: [3922, 3943],
  R407C: [1774, 1624],
  R410A: [2088, 1924],
  R507A: [3985, 3985],
  R448A: [1387, 1273],
  R449A: [1397, 1282],
  R452A: [2140, 2140],
  R454B: [466, 466],
  R513A: [631, 573],
  R1234YF: [4, 0.5],
  R1234ZE: [6, 1],
  R290: [3, 0.02],
  R600A: [3, 0.02],
  R1270: [2, 1.8],
  R744: [1, 1],
};

export function referenceGwp(code: string | undefined): [number, number] | undefined {
  if (!code) return undefined;
  const key = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  // "R-1234ze(E)" normalises to R1234ZEE.
  return GWP_REFERENCE[key] ?? GWP_REFERENCE[key.replace(/E$/, '')];
}

/**
 * Turns European decimal commas into points without breaking thousands separators:
 * "9,4 kg" -> "9.4 kg", "1,200 W" -> "1200 W". A comma followed by exactly three digits (and no more)
 * after a group of one to three digits that does not start with 0 is a thousands separator.
 */
export function normaliseDecimals(text: string): string {
  return text
    .replace(/(?<![\d.,])([1-9]\d{0,2})((?:,\d{3})+)(?![\d])/g, (_, head: string, tail: string) => head + tail.replace(/,/g, ''))
    .replace(/(\d),(\d)/g, '$1.$2');
}

const num = (raw: string) => Number(raw);
const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;
const NUM = String.raw`(\d{1,6}(?:\.\d{1,3})?)`;

const WEIGHT_WORDS = /(NET|GROSS|WEIGHT|MASS|MASSE|POIDS|PESO|GEWICHT|LIFT|TARE)/;

const REFRIGERANT_CODE = String.raw`R[-\s]?[0-9OolI]{2,4}[A-Za-z]{0,2}`;

function readCharge(text: string): { kg?: number; raw?: string } {
  // Labelled: "Charge 9.4 kg", "Refrigerant charge: 450 g", "Amount 0.90 kg".
  const labelled = text.match(new RegExp(String.raw`(?:AMOUNT|CHARGE|QUANTITY|QTY|POIDS|QUANTITE|QUANTITÉ|FILLING)[^0-9\n]{0,24}${NUM}\s*(?:±\s*\d+(?:\.\d+)?\s*)?(KG|G)\b`, 'i'));
  const found: Array<{ kg: number; raw: string }> = [];
  const add = (raw: string, unit: string, before: string, after: string) => {
    if (WEIGHT_WORDS.test(before.toUpperCase()) || WEIGHT_WORDS.test(after.toUpperCase())) return;
    const value = num(raw);
    if (!Number.isFinite(value) || value <= 0) return;
    const kg = unit.toLowerCase() === 'g' ? value / 1000 : value;
    if (kg > 10000) return;
    found.push({ kg: round(kg, 3), raw });
  };
  if (labelled) add(labelled[1], labelled[2], '', '');
  // Beside the code: "R410A 9.4 kg", "R32: 0.62kg", "9.4 kg R410A".
  const after = new RegExp(String.raw`(?<![A-Za-z0-9])${REFRIGERANT_CODE}[\s:=/]*${NUM}\s*(kg|g)\b`, 'gi');
  for (const m of text.matchAll(after)) add(m[1], m[2], '', '');
  const before = new RegExp(String.raw`${NUM}\s*(kg|g)\s*(?:OF\s+)?${REFRIGERANT_CODE}(?![A-Za-z0-9])`, 'gi');
  for (const m of text.matchAll(before)) {
    const lead = text.slice(Math.max(0, (m.index ?? 0) - 20), m.index ?? 0);
    add(m[1], m[2], lead, '');
  }
  const distinct = new Set(found.map((item) => item.kg));
  // A bare "833 kg" elsewhere on the plate is a machine weight and is never considered.
  return distinct.size === 1 ? { kg: found[0].kg, raw: found[0].raw } : {};
}

function readGwp(text: string): { gwp?: number; raw?: string } {
  const re = new RegExp(String.raw`\bGWP\b(?:\s*\(?\s*(?:AR\s?\d|100(?:\s*Y(?:EA)?RS?)?)\s*\)?)?\s*[:=]?\s*(\d{1,5}(?:\.\d+)?)(?:\s(\d)(?=\s|$))?`, 'gi');
  const found = new Map<number, string>();
  for (const m of text.matchAll(re)) {
    let raw = m[1];
    let value = num(raw);
    // OCR often reads the decimal point as a space: "2087 5".
    if (m[2] !== undefined && !raw.includes('.') && raw.length >= 3) {
      raw = `${raw}.${m[2]}`;
      value = num(raw);
    }
    if (Number.isFinite(value) && value >= 0 && value <= 30000) found.set(value, raw);
  }
  if (found.size !== 1) return {};
  const [value, raw] = [...found][0];
  return { gwp: value, raw };
}

function readCo2e(text: string): { tonnes?: number; raw?: string } {
  const sub = String.raw`CO\s*[2₂,.]?`;
  const patterns = [
    // tCO2eq 19.6, t CO2 eq 19.6, tCO2e: 19.6
    new RegExp(String.raw`\bT\s*${sub}\s*E(?:Q\.?|QUIV\w*)?\b\.?\s*[:=]?\s*${NUM}`, 'gi'),
    // CO2e (t) 19.6, CO2 eq. (t): 19.6
    new RegExp(String.raw`${sub}\s*E(?:Q\.?|QUIV\w*)?\s*\(\s*T\s*\)\s*[:=]?\s*${NUM}`, 'gi'),
    // tonnes CO2 equivalent 19.6
    new RegExp(String.raw`TONNES?\s+(?:OF\s+)?${sub}\s*(?:E|EQ|EQUIV\w*)\b\.?\s*[:=]?\s*${NUM}`, 'gi'),
    // 19.6 tCO2eq
    new RegExp(String.raw`(?<!GWP\s*[:=]?\s*)${NUM}\s*T\s*${sub}\s*E(?:Q\.?|QUIV\w*)?\b`, 'gi'),
  ];
  // The first spelling that appears wins, so "GWP 675 tCO2e 5.0" is not read as two answers.
  for (const re of patterns) {
    const found = new Map<number, string>();
    for (const m of text.matchAll(re)) {
      const value = num(m[1]);
      if (Number.isFinite(value) && value > 0 && value <= 100000) found.set(value, m[1]);
    }
    if (found.size === 1) {
      const [value, raw] = [...found][0];
      return { tonnes: value, raw };
    }
    if (found.size > 1) return {};
  }
  return {};
}

const EFFICIENCY_METRICS: EfficiencyMetric[] = ['EER', 'COP', 'SEER', 'SCOP', 'ESEER', 'IPLV'];

function readEfficiency(text: string): { list: EfficiencyReading[]; raw: Partial<Record<EfficiencyMetric, string>> } {
  const list: EfficiencyReading[] = [];
  const raw: Partial<Record<EfficiencyMetric, string>> = {};
  for (const metric of EFFICIENCY_METRICS) {
    const re = new RegExp(String.raw`(?<![A-Za-z0-9])${metric}(?![A-Za-z0-9])\s*(?:\([^)]{0,12}\))?\s*[:=]?\s*(\d{1,2}(?:\.\d{1,2})?)(?![\d.]*\d)`, 'gi');
    const values = new Map<number, string>();
    for (const m of text.matchAll(re)) {
      const value = num(m[1]);
      if (value >= 0.5 && value <= 30) values.set(value, m[1]);
    }
    if (values.size === 1) {
      const [value, printed] = [...values][0];
      list.push({ metric, value });
      raw[metric] = `${metric} ${printed}`;
    }
  }
  return { list, raw };
}

function readEnergyClass(text: string): { value?: string; raw?: string } {
  const m = text.match(/ENERGY\s+(?:EFFICIENCY\s+)?(?:CLASS|LABEL|RATING)\s*[:=]?\s*([A-G]\+{0,3})(?![A-Z0-9])/i);
  return m ? { value: m[1].toUpperCase(), raw: m[0] } : {};
}

function readConsumption(text: string): { reading?: EnergyConsumptionReading; raw?: string } {
  const yearUnit = String.raw`KWH\s*(?:\/|PER)\s*(?:ANNUM|A|YR|YEAR|Y|AN)(?![A-Z0-9])`;
  const dayUnit = String.raw`KWH\s*(?:\/|PER)\s*(?:24\s*H|DAY|D)(?![A-Z0-9])`;
  const collect = (unit: string) => {
    const values = new Map<number, string>();
    for (const re of [new RegExp(String.raw`${NUM}\s*${unit}`, 'gi'), new RegExp(String.raw`${unit}\s*[:=]?\s*${NUM}(?![\d.]*\d)`, 'gi')]) {
      for (const m of text.matchAll(re)) values.set(num(m[1]), m[1]);
    }
    return values;
  };
  const year = collect(yearUnit);
  if (year.size === 1) {
    const [value, raw] = [...year][0];
    if (value >= 1 && value <= 1_000_000) return { reading: { value, unit: 'kWh/year' }, raw };
  }
  if (year.size > 1) return {};
  const day = collect(dayUnit);
  if (day.size === 1) {
    const [value, raw] = [...day][0];
    if (value >= 0.01 && value <= 50) return { reading: { value, unit: 'kWh/24h' }, raw };
  }
  return {};
}

function readCurrent(text: string): { amps?: number; raw?: string } {
  const collect = (re: RegExp) => {
    const values = new Map<number, string>();
    for (const m of text.matchAll(re)) values.set(num(m[1]), m[1]);
    return values;
  };
  const pick = (values: Map<number, string>) => {
    if (values.size !== 1) return undefined;
    const [amps, raw] = [...values][0];
    return amps > 0 && amps <= 2000 ? { amps, raw } : undefined;
  };
  // "Rated current 8.5A" wins over a plain "Current 5.0A (0.9~7.8)", which is the nominal running current.
  const rated = collect(/(?:RATED\s+CURRENT|RLA|FLA|MAX\.?\s+CURRENT)\s*[:=]?\s*(\d{1,4}(?:\.\d{1,2})?)\s*A?(?![A-Z0-9])/gi);
  if (rated.size) return pick(rated) ?? {};
  const plain = collect(/(?<!RATED\s)(?:CURRENT|AMPS?)\s*[:=]?\s*(\d{1,4}(?:\.\d{1,2})?)\s*A?(?![A-Z0-9])/gi);
  if (plain.size) return pick(plain) ?? {};
  // A bare "72A" counts only on a line that also carries the voltage or frequency, where it is the supply current.
  const bare = new Map<number, string>();
  for (const line of text.split('\n')) {
    if (!/(?<![\d.])\d{3}\s*V\b|\bHZ\b/i.test(line)) continue;
    for (const m of line.matchAll(/(?<![\d.A-Za-z])(\d{1,4}(?:\.\d{1,2})?)\s*A(?![A-Za-z0-9])/g)) bare.set(num(m[1]), m[1]);
  }
  return pick(bare) ?? {};
}

function readFrequency(text: string): { hz?: number; raw?: string } {
  const found = new Map<number, string>();
  for (const m of text.matchAll(/(?<![\d.])(\d{1,3})(?:\s*([-–\/])\s*(\d{1,3}))?\s*HZ\b/gi)) {
    const first = num(m[1]);
    const second = m[3] !== undefined ? num(m[3]) : undefined;
    // "50/60 Hz" is a choice of supplies, not a reading; "3-50 Hz" is an inverter range read at its top.
    if (m[2] === '/' && second !== undefined) return {};
    const value = second !== undefined ? Math.max(first, second) : first;
    if (value >= 16 && value <= 400) found.set(value, m[3] ?? m[1]);
  }
  if (found.size !== 1) return {};
  const [hz, raw] = [...found][0];
  return { hz, raw };
}

function readPressures(text: string): Pick<PlateExtras, 'psLowBar' | 'psHighBar'> & { raw: { low?: string; high?: string } } {
  const out: { low?: number; high?: number; raw: { low?: string; high?: string } } = { raw: {} };
  const ok = (value: number) => value > 0 && value <= 200;
  const set = (side: 'low' | 'high', raw: string) => {
    const value = num(raw);
    if (ok(value) && out[side] === undefined) { out[side] = value; out.raw[side] = raw; }
  };
  // Split AC plates give MPa: "Max. pressure Discharge 4.5MPa Suction 1.9MPa" is 45 and 19 bar.
  for (const [side, word] of [['high', 'DISCHARGE'], ['low', 'SUCTION']] as const) {
    const m = text.match(new RegExp(String.raw`${word}\s*[:=]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*MPA`, 'i'));
    if (m) {
      const bar = round(num(m[1]) * 10, 1);
      if (ok(bar) && out[side] === undefined) { out[side] = bar; out.raw[side] = m[1]; }
    }
  }
  // Inline: "PS high 45 bar", "PS (low) 24.5 bar", "PS-HP 45 bar".
  for (const m of text.matchAll(/\bPS\s*[-:]?\s*\(?\s*(LOW|HIGH|LP|HP)\s*\)?\s*[:=]?\s*(\d{1,3}(?:\.\d{1,2})?)\s*BAR\b/gi)) {
    set(/^(LOW|LP)$/i.test(m[1]) ? 'low' : 'high', m[2]);
  }
  if (out.low !== undefined || out.high !== undefined) return { psLowBar: out.low, psHighBar: out.high, raw: out.raw };
  // Columns: labels on one line, values on the next in the same order ("PS low PS high TS HP switch" / "24.5 bar 45 bar ... 40.5 bar").
  const lines = text.split('\n');
  for (let i = 0; i < lines.length - 1; i++) {
    const labels = [...lines[i].matchAll(/\bPS\s*(LOW|HIGH)\b|\bHP\s*SWITCH\b/gi)].map((m) => m[1]?.toLowerCase() ?? 'hp');
    if (!labels.includes('low') || !labels.includes('high')) continue;
    const bars = [...lines[i + 1].matchAll(/(\d{1,3}(?:\.\d{1,2})?)\s*BAR\b/gi)].map((m) => m[1]);
    // Only trust the columns when there is exactly one value per pressure label.
    if (bars.length !== labels.length) continue;
    labels.forEach((label, index) => { if (label === 'low' || label === 'high') set(label, bars[index]); });
    break;
  }
  return { psLowBar: out.low, psHighBar: out.high, raw: out.raw };
}

function readIp(text: string): { value?: string; raw?: string } {
  // OCR often reads the capital I as a bar or a one, so "|PX4" counts when it is the IPX form.
  const m = text.match(/(?<![A-Za-z0-9])(?:IP\s?([0-6X][0-9X])|[|1l]PX([0-9]))(?![A-Za-z0-9])/i);
  if (!m) return {};
  return { value: `IP${(m[1] ?? `X${m[2]}`).toUpperCase()}`, raw: m[0] };
}

const COUNTRIES = '(?:ITALY|ITALIA|GERMANY|CHINA|JAPAN|THAILAND|MALAYSIA|KOREA|TURKEY|POLAND|FRANCE|SPAIN|INDIA|USA|CZECH|SLOVAKIA|MEXICO|BRAZIL|VIETNAM|INDONESIA|SINGAPORE)';

function readManufactureDate(text: string): { value?: string; raw?: string } {
  const year = (value: number) => value >= 1990 && value <= new Date().getFullYear() + 1;
  const hits = new Map<string, string>();
  for (const m of text.matchAll(/(?<![\d/.-])(0?[1-9]|1[0-2])\s*[/.-]\s*((?:19|20)\d{2})(?!\d)/g)) {
    if (year(num(m[2]))) hits.set(`${m[2]}-${m[1].padStart(2, '0')}`, m[0]);
  }
  for (const m of text.matchAll(/(?<!\d)((?:19|20)\d{2})\s*[/.-]\s*(0[1-9]|1[0-2])(?![\d-])/g)) {
    if (year(num(m[1]))) hits.set(`${m[1]}-${m[2]}`, m[0]);
  }
  // "ITALY 82018" or "DATE 82018": the slash was lost, so a month digit runs into the year. Needs a country or date label.
  for (const m of text.matchAll(new RegExp(String.raw`(?:${COUNTRIES}|DATE|MFD|MFG|MANUFACTURED|PROD\.?)\s*[:.]?\s*(0?[1-9]|1[0-2])\s*((?:19|20)\d{2})(?!\d)`, 'gi'))) {
    if (year(num(m[2]))) hits.set(`${m[2]}-${m[1].padStart(2, '0')}`, `${m[1]}${m[2]}`);
  }
  if (hits.size !== 1) return {};
  const [value, raw] = [...hits][0];
  return { value, raw };
}

const near = (a: number, b: number, tolerance: number) => b !== 0 && Math.abs(a - b) / Math.abs(b) <= tolerance;

/**
 * Reads everything this module covers. `catalogueGwp` is the registry's GWP for the refrigerant the
 * plate names, when the caller has one; the built-in reference table is used otherwise.
 */
export function extractPlateExtras(rawText: string, options: { refrigerantCode?: string; catalogueGwp?: number } = {}): PlateExtras {
  const text = normaliseDecimals(rawText.replace(/[ \t]+/g, ' '));

  const charge = readCharge(text);
  const gwp = readGwp(text);
  const co2e = readCo2e(text);
  const eff = readEfficiency(text);
  const consumption = readConsumption(text);
  const current = readCurrent(text);
  const frequency = readFrequency(text);
  const pressures = readPressures(text);
  const ip = readIp(text);
  const date = readManufactureDate(text);
  const energyClass = readEnergyClass(text);

  let chargeKg = charge.kg;
  let chargeNote: string | undefined;
  let co2eTonnes = co2e.tonnes;
  let co2eSource: PlateExtras['co2eSource'] = co2e.tonnes !== undefined ? 'read' : undefined;
  let co2eNote: string | undefined;
  let gwpNote: string | undefined;
  let gwpReference: number | undefined;

  // Lost decimal point: the charge and the plate's own tCO2e agree only if the charge is a tenth of what was read.
  if (chargeKg !== undefined && gwp.gwp !== undefined && co2eTonnes !== undefined) {
    const expected = (chargeKg * gwp.gwp) / 1000;
    if (!near(expected, co2eTonnes, 0.02)) {
      const tenth = round(chargeKg / 10, 3);
      if (near((tenth * gwp.gwp) / 1000, co2eTonnes, 0.02)) {
        chargeKg = tenth;
        chargeNote = `Read as ${charge.raw} kg, but that does not match ${co2eTonnes} tCO2e at GWP ${gwp.gwp}. The decimal point looks missing, so ${tenth} kg was used. Check the plate.`;
      } else {
        co2eNote = `Charge × GWP gives ${round(expected, 1)} tCO2e, but the plate says ${co2eTonnes}. One of the three was misread.`;
      }
    }
  }

  // No GWP printed: use the registry's figure, or the built-in one, and say so.
  let gwpValue = gwp.gwp;
  let gwpSource: PlateExtras['gwpSource'] = gwp.gwp !== undefined ? 'plate' : undefined;
  if (gwpValue === undefined) {
    const fallback = options.catalogueGwp !== undefined && options.catalogueGwp > 0 ? options.catalogueGwp : referenceGwp(options.refrigerantCode)?.[0];
    if (fallback !== undefined) {
      gwpValue = fallback;
      gwpSource = 'catalogue';
    }
  }

  if (co2eTonnes === undefined && chargeKg !== undefined && gwpValue !== undefined) {
    co2eTonnes = round((chargeKg * gwpValue) / 1000, 2);
    co2eSource = 'computed';
    co2eNote = `Computed from charge × GWP (${chargeKg} kg × ${gwpValue}${gwpSource === 'catalogue' ? ', the catalogue figure for ' + (options.refrigerantCode ?? 'this refrigerant') : ''}); not printed on the plate.`;
  }

  // GWP against what we know for the refrigerant.
  if (gwp.gwp !== undefined) {
    const reference: number[] = options.catalogueGwp !== undefined && options.catalogueGwp > 0
      ? [options.catalogueGwp]
      : referenceGwp(options.refrigerantCode) ?? [];
    if (reference.length) {
      const tiny = (value: number) => value < 20;
      const matches = reference.some((ref) => (tiny(ref) && tiny(gwp.gwp!) ? Math.abs(ref - gwp.gwp!) <= 10 : near(gwp.gwp!, ref, 0.05)));
      if (!matches) {
        gwpReference = reference[0];
        gwpNote = `Plate GWP ${gwp.gwp} differs from ${gwpReference} for ${options.refrigerantCode ?? 'this refrigerant'} by more than 5%. Check the plate.`;
      }
    }
  }

  return {
    chargeKg,
    chargeNote,
    gwp: gwpValue,
    gwpSource,
    gwpReference,
    gwpNote,
    co2eTonnes,
    co2eSource,
    co2eNote,
    efficiency: eff.list,
    energyClass: energyClass.value,
    energyConsumption: consumption.reading,
    ratedCurrentA: current.amps,
    frequencyHz: frequency.hz,
    psLowBar: pressures.psLowBar,
    psHighBar: pressures.psHighBar,
    ipRating: ip.value,
    manufactureDate: date.value,
    evidence: {
      chargeKg: charge.raw,
      gwp: gwp.raw,
      co2eTonnes: co2e.raw,
      ratedCurrentA: current.raw,
      frequencyHz: frequency.raw,
      psLowBar: pressures.raw.low,
      psHighBar: pressures.raw.high,
      energyConsumption: consumption.raw,
      ipRating: ip.raw,
      manufactureDate: date.raw,
      energyClass: energyClass.raw,
      ...Object.fromEntries(Object.entries(eff.raw).map(([metric, printed]) => [`eff:${metric}`, printed])),
    },
  };
}

/** Cooling capacity divided by nominal power input. Both must have been read, and the result must be believable. */
export function computeEer(coolingCapacityKw: number | undefined, powerInputKw: number | undefined): number | undefined {
  if (!coolingCapacityKw || !powerInputKw) return undefined;
  const eer = round(coolingCapacityKw / powerInputKw, 2);
  return eer >= 0.5 && eer <= 12 ? eer : undefined;
}

/** Hyphenated model-like tokens in the text ("UNI-RAC12I"), for telling a model barcode from a serial. */
export function modelLikeTokens(text: string): string[] {
  const upper = text.toUpperCase();
  return [...upper.matchAll(/(?<![A-Z0-9-])([A-Z]{2,6}-[A-Z]{1,5}\s?\d{1,4}[A-Z0-9]?)(?![A-Z0-9-])/g)].map((m) => m[1].replace(/\s+/g, ''));
}

/** The model-like token that appears more than once and more often than any other; undefined on a tie or a single sighting. */
export function repeatedModelToken(text: string): string | undefined {
  const counts = new Map<string, number>();
  for (const token of modelLikeTokens(text)) counts.set(token, (counts.get(token) ?? 0) + 1);
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  return ranked[0] && ranked[0][1] >= 2 && ranked[0][1] > (ranked[1]?.[1] ?? 0) ? ranked[0][0] : undefined;
}

const SAFETY_CLASS = String.raw`(A1|A2L|A2|A3|B1|B2L|B2|B3)(?![A-Za-z0-9])`;

/**
 * The ASHRAE 34 / ISO 817 safety class when the plate prints one. Accepted only beside a safety, class or group
 * label, or right after the refrigerant code ("R32 (A2L)"). A stray A1 or B2 in a model code or fuse rating never counts.
 */
export function readSafetyClass(rawText: string): { value?: string; raw?: string } {
  const text = rawText.toUpperCase().replace(/[ \t]+/g, ' ');
  const found = new Map<string, string>();
  const labelled = new RegExp(String.raw`(?<![A-Z])((?:REFRIGERANT\s+)?SAFETY\s+(?:GROUP|CLASS|CLASSIFICATION)|ASHRAE\s*(?:STANDARD\s*)?34(?:\s*(?:SAFETY\s*)?(?:GROUP|CLASS))?|ISO\s*817(?:\s*(?:GROUP|CLASS))?|(?:REFRIGERANT\s+)?GROUP|(?:REFRIGERANT\s+)?CLASS)\s*[:=]?\s*${SAFETY_CLASS}`, 'g');
  for (const m of text.matchAll(labelled)) {
    // "Energy class", "climate class" and the like are other things.
    const before = text.slice(Math.max(0, (m.index ?? 0) - 10), m.index ?? 0);
    if (/(ENERGY|CLIMATE|INSULATION|PROTECTION|ISOLATION|TEMP\.?)\s*$/.test(before)) continue;
    found.set(m[2], m[0]);
  }
  const beside = new RegExp(String.raw`(?<![A-Za-z0-9])${REFRIGERANT_CODE}\s*[(/,\-\s]\s*${SAFETY_CLASS}`, 'gi');
  for (const m of text.matchAll(beside)) found.set(m[1].toUpperCase(), m[0]);
  if (found.size !== 1) return {};
  const [value, raw] = [...found][0];
  return { value, raw };
}
