// Reads voltage, phase, rated power input and cooling capacity from nameplate text.
// Conservative: when the text is ambiguous or contradicts itself, the field is left empty.

import { normaliseDecimals } from '@/lib/nameplate-extra';

export interface ElectricalReading {
  voltageV?: number;
  /** Set when a voltage range was read, saying which value was taken. */
  voltageNote?: string;
  phase?: 'single' | 'three';
  /** Set when the phase was inferred from a 220-240 V supply rather than printed. */
  phaseNote?: string;
  /** The "Rated power input" figure, or the only power input figure on the plate. */
  ratedPowerKw?: number;
  /** The plain "Power input" (nominal) figure, used for the efficiency calculation. */
  powerInputKw?: number;
  coolingCapacityKw?: number;
  /** The number as printed on the plate, so the scanner can look up how well it was read. */
  evidence: { voltageV?: string; ratedPowerKw?: string; powerInputKw?: string; coolingCapacityKw?: string };
}

const BTU_PER_KW = 3412;
const NUM = String.raw`(\d{1,5}(?:[.,]\d{1,3})?)`;
const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;
const toNumber = (raw: string) => Number(raw.replace(',', '.'));
const inRange = (value: number, max: number) => Number.isFinite(value) && value > 0 && value <= max;

function readVoltage(text: string): Pick<ElectricalReading, 'voltageV' | 'voltageNote'> & { raw?: string } {
  const found: Array<{ low: number; high: number; raw: string; labelled: boolean }> = [];
  const withUnit = new RegExp(String.raw`(?<![\d.])(\d{3})(?:\s*(?:-|–|—|TO|~)\s*(\d{3}))?\s*V(?:\s?AC)?(?![A-Z])`, 'g');
  for (const m of text.matchAll(withUnit)) {
    const low = Number(m[1]);
    const high = m[2] ? Number(m[2]) : low;
    found.push({ low: Math.min(low, high), high: Math.max(low, high), raw: m[2] ? m[2] : m[1], labelled: false });
  }
  const labelled = new RegExp(String.raw`VOLT(?:AGE|S)?\s*[:=.]?\s*(?<![\d.])(\d{3})(?:\s*(?:-|–|—|TO)\s*(\d{3}))?(?![\d.])`, 'g');
  for (const m of text.matchAll(labelled)) {
    const low = Number(m[1]);
    const high = m[2] ? Number(m[2]) : low;
    found.push({ low: Math.min(low, high), high: Math.max(low, high), raw: m[2] ? m[2] : m[1], labelled: true });
  }
  const plausible = found.filter((item) => item.low >= 100 && item.high <= 1000);
  const pool = plausible.some((item) => item.labelled) ? plausible.filter((item) => item.labelled) : plausible;
  const distinct = new Set(pool.map((item) => `${item.low}-${item.high}`));
  if (distinct.size !== 1) return {};
  const pick = pool[0];
  // A range is read at its upper end, the figure the supply is designed to.
  return pick.low === pick.high
    ? { voltageV: pick.high, raw: pick.raw }
    : { voltageV: pick.high, raw: pick.raw, voltageNote: `Range ${pick.low}-${pick.high} V on the plate; took the upper value, ${pick.high} V.` };
}

function readPhase(text: string): ElectricalReading['phase'] {
  const seen = new Set<'single' | 'three'>();
  if (/\b(?:SINGLE|1)[\s-]*PHASE\b/.test(text)) seen.add('single');
  if (/\b(?:THREE|3)[\s-]*PHASE\b/.test(text)) seen.add('three');
  for (const m of text.matchAll(/(?<![\d.])([13])\s*N?\s*(?:PH\b|~|Ø|Φ)/g)) seen.add(m[1] === '1' ? 'single' : 'three');
  return seen.size === 1 ? [...seen][0] : undefined;
}

function readPower(text: string): { kw?: number; raw?: string; nominalKw?: number; nominalRaw?: string } {
  const label = String.raw`(COOLING\s+(?:POWER\s+)?INPUT|COOLING\s+POWER|RATED\s+INPUT(?:\s+POWER)?|POWER\s+INPUT|INPUT\s+POWER|RATED\s+POWER(?:\s+INPUT)?|POWER\s+CONSUMPTION|NOMINAL\s+POWER)`;
  const re = new RegExp(String.raw`${label}\s*(?:\([^)]{0,12}\))?\s*[:=.]?\s*${NUM}\s*(KW|W)\b`, 'g');
  const found: Array<{ kw: number; raw: string; cooling: boolean; rated: boolean }> = [];
  for (const m of text.matchAll(re)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 14), m.index ?? 0);
    if (/HEAT/.test(before) || /HEAT/.test(m[1])) continue;
    const value = toNumber(m[2]);
    const kw = m[3] === 'W' ? round(value / 1000, 3) : value;
    // Only the first value after a label is read, so in a Cooling | Heating table that is the cooling column.
    if (inRange(kw, 5000)) found.push({ kw, raw: m[2], cooling: m[1].startsWith('COOLING'), rated: /^RATED\s+POWER/.test(m[1]) });
  }
  const cooling = found.filter((item) => item.cooling);
  const pool = cooling.length ? cooling : found;
  const distinct = new Set(pool.map((item) => item.kw));
  const nominal = new Set(pool.filter((item) => !item.rated).map((item) => item.kw));
  const nominalPick = pool.find((item) => !item.rated);
  const rated = pool.filter((item) => item.rated);
  const ratedDistinct = new Set(rated.map((item) => item.kw));
  // "Rated power input" and a plain "Power input" can both be printed with different values; keep each in its own field.
  if (rated.length && nominalPick && nominal.size === 1) {
    return {
      kw: ratedDistinct.size === 1 ? rated[0].kw : undefined,
      raw: ratedDistinct.size === 1 ? rated[0].raw : undefined,
      nominalKw: nominalPick.kw,
      nominalRaw: nominalPick.raw,
    };
  }
  if (distinct.size !== 1) return {};
  return { kw: pool[0].kw, raw: pool[0].raw, ...(nominalPick && nominal.size === 1 ? { nominalKw: nominalPick.kw, nominalRaw: nominalPick.raw } : {}) };
}

function readCooling(text: string): { kw?: number; raw?: string } {
  const unit = String.raw`(KW|W|BTU\s*/?\s*H(?:R)?|BTUH?)\b`;
  const label = String.raw`(?:COOLING\s+CAPACITY|CAPACITY\s*\(?\s*COOLING\s*\)?|COOLING\s+CAP\.?|REFRIGERATING\s+CAPACITY|NOMINAL\s+COOLING(?:\s+CAPACITY)?|RATED\s+COOLING(?:\s+CAPACITY)?)`;
  const re = new RegExp(String.raw`${label}\s*(?:\([^)]{0,12}\))?\s*[:=.]?\s*${NUM}\s*${unit}`, 'g');
  const found: Array<{ kw: number; raw: string }> = [];
  const add = (rawNumber: string, rawUnit: string) => {
    const value = toNumber(rawNumber);
    const kw = rawUnit === 'KW' ? value : rawUnit === 'W' ? round(value / 1000, 3) : round(value / BTU_PER_KW, 2);
    if (inRange(kw, 10_000)) found.push({ kw, raw: rawNumber });
  };
  for (const m of text.matchAll(re)) add(m[1], m[2]);
  // A bare "CAPACITY 12000 BTU/H" counts only when the plate never mentions heating, so the two cannot be mixed up.
  if (!found.length && !/HEAT/.test(text)) {
    for (const m of text.matchAll(new RegExp(String.raw`CAPACITY\s*[:=.]?\s*${NUM}\s*(BTU\s*/?\s*H(?:R)?|BTUH?)\b`, 'g'))) add(m[1], m[2]);
  }
  // A "Cooling | Heating" table: a "Capacity 12000Btu/h (2700~13000W) | 12000Btu/h" row is read at its first, cooling, value.
  if (!found.length && /COOLING[\s|]+HEATING/.test(text)) {
    for (const m of text.matchAll(new RegExp(String.raw`(?<![A-Z])CAPACITY\s*[:=.]?\s*${NUM}\s*(KW|W|BTU\s*/?\s*H(?:R)?|BTUH?)\b`, 'g'))) add(m[1], m[2]);
  }
  const distinct = new Set(found.map((item) => item.kw));
  return distinct.size === 1 ? { kw: found[0].kw, raw: found[0].raw } : {};
}

/** 220-240 V is a single-phase supply. 400 V alone says nothing, and 208-230 V is left open because it is used for both. */
function inferPhase(voltage: ReturnType<typeof readVoltage>, phase: ElectricalReading['phase']): Pick<ElectricalReading, 'phase' | 'phaseNote'> {
  if (phase) return { phase };
  const note = voltage.voltageNote;
  const lows = note?.match(/Range (\d+)-(\d+)/);
  const low = lows ? Number(lows[1]) : voltage.voltageV;
  const high = voltage.voltageV;
  if (low !== undefined && high !== undefined && low >= 220 && high <= 240) {
    return { phase: 'single', phaseNote: `Single phase assumed from the ${low === high ? `${high} V` : `${low}-${high} V`} supply; the plate does not say. Check it.` };
  }
  return {};
}

export function extractElectrical(rawText: string): ElectricalReading {
  // Decimal commas become points and "1,200 W" stays a thousand, before any number is read.
  const text = normaliseDecimals(rawText.toUpperCase().replace(/[ \t]+/g, ' '));
  const voltage = readVoltage(text);
  const power = readPower(text);
  const cooling = readCooling(text);
  return {
    voltageV: voltage.voltageV,
    voltageNote: voltage.voltageNote,
    ...inferPhase(voltage, readPhase(text)),
    ratedPowerKw: power.kw,
    powerInputKw: power.nominalKw,
    coolingCapacityKw: cooling.kw,
    evidence: { voltageV: voltage.raw, ratedPowerKw: power.raw, powerInputKw: power.nominalRaw, coolingCapacityKw: cooling.raw },
  };
}
