export type ScanFillKey = 'manufacturer' | 'model' | 'serialNumber' | 'chargeKg' | 'ratedPowerKw' | 'voltageV' | 'phase' | 'coolingCapacityKw';

export const SCAN_FILL_LABELS: Record<ScanFillKey, string> = {
  manufacturer: 'manufacturer',
  model: 'model',
  serialNumber: 'serial number',
  chargeKg: 'charge',
  ratedPowerKw: 'rated power',
  voltageV: 'voltage',
  phase: 'phase',
  coolingCapacityKw: 'cooling capacity',
};

/** The electrical and charge fields, which live in the collapsible section of the dialog. */
export const ELECTRICAL_SCAN_KEYS: ScanFillKey[] = ['chargeKg', 'ratedPowerKw', 'voltageV', 'phase', 'coolingCapacityKw'];

export interface ScanMerge<T> {
  values: T;
  filled: ScanFillKey[];
  kept: ScanFillKey[];
}

/** Fills only empty fields from a nameplate scan. Fields the user already typed are kept and reported. */
export function mergeScanIntoForm<T extends Record<ScanFillKey, string>>(current: T, scanned: Partial<Record<ScanFillKey, string | undefined>>): ScanMerge<T> {
  const values = { ...current };
  const filled: ScanFillKey[] = [];
  const kept: ScanFillKey[] = [];
  for (const key of Object.keys(SCAN_FILL_LABELS) as ScanFillKey[]) {
    const next = scanned[key]?.trim();
    if (!next || next === current[key]?.trim()) continue;
    if (current[key]?.trim()) {
      kept.push(key);
    } else {
      (values as Record<ScanFillKey, string>)[key] = next;
      filled.push(key);
    }
  }
  return { values, filled, kept };
}

/** One-line note for the dialog, e.g. "Filled manufacturer and model. Kept your serial number." */
export function describeScanMerge(filled: ScanFillKey[], kept: ScanFillKey[]): string {
  const list = (keys: ScanFillKey[]) => {
    const names = keys.map((key) => SCAN_FILL_LABELS[key]);
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  };
  const parts: string[] = [];
  if (filled.length) parts.push(`Filled ${list(filled)}.`);
  if (kept.length) parts.push(`Kept your ${list(kept)}.`);
  return parts.length ? parts.join(' ') : 'The scan found nothing new for these fields.';
}

const compact = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

/** The catalogue entry whose label is the plate's code (R32, R-32 and r 32 all match), or null. */
export function pickRefrigerantMatch<T extends { ashraeCode: string | null; odsName: string | null }>(results: T[], code: string): T | null {
  const wanted = compact(code);
  if (!wanted) return null;
  return results.find((item) => [item.ashraeCode, item.odsName].some((label) => label && compact(label) === wanted)) ?? null;
}
