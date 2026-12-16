// Certificates of Conformity are issued for commercial and industrial installations only.
// Pure and client-safe so the form, the API and the tests agree.

export const SECTORS = ['domestic', 'commercial', 'industrial'] as const;
export type Sector = (typeof SECTORS)[number];

export const SECTOR_LABELS: Record<Sector, string> = {
  domestic: 'Domestic',
  commercial: 'Commercial',
  industrial: 'Industrial',
};

export const COC_SECTOR_HELP = 'Certificates of Conformity are issued for commercial and industrial installations only.';
export const COC_SECTOR_REFUSAL = 'Certificates of Conformity are issued for commercial and industrial installations only. This installation is domestic.';
export const COC_SECTOR_MISSING = 'Set the installation sector before requesting a Certificate of Conformity.';

/** Heaviest single charge a CoC accepts. Anything above is almost certainly a typing slip. */
export const MAX_CHARGE_KG = 5000;
export const MAX_COC_PHOTOS = 10;

export function isSector(value: unknown): value is Sector {
  return typeof value === 'string' && (SECTORS as readonly string[]).includes(value);
}

export function sectorLabel(sector: string | null | undefined): string {
  return isSector(sector) ? SECTOR_LABELS[sector] : 'Not set';
}

/** True for commercial and industrial installations. Domestic and unset sectors are not eligible. */
export function isCocEligible(sector: string | null | undefined): boolean {
  return sector === 'commercial' || sector === 'industrial';
}

export interface CocRequestInput {
  sector: string | null | undefined;
  refrigerantCode: unknown;
  chargeKg: unknown;
  /** Photos already on the installation plus any being sent with the request. */
  photoCount: number;
}

export type CocValidation =
  | { ok: true; refrigerantCode: string; chargeKg: number }
  | { ok: false; error: string; status: 400 };

/** The rules a CoC request must pass, in the order a technician fixes them. */
export function validateCocRequest(input: CocRequestInput): CocValidation {
  if (!isSector(input.sector)) return { ok: false, status: 400, error: COC_SECTOR_MISSING };
  if (!isCocEligible(input.sector)) return { ok: false, status: 400, error: COC_SECTOR_REFUSAL };
  const code = typeof input.refrigerantCode === 'string' ? input.refrigerantCode.trim() : '';
  if (!code) return { ok: false, status: 400, error: 'Choose the refrigerant used.' };
  if (code.length > 50) return { ok: false, status: 400, error: 'The refrigerant name is too long.' };
  const charge = typeof input.chargeKg === 'number' ? input.chargeKg : typeof input.chargeKg === 'string' && input.chargeKg.trim() ? Number(input.chargeKg) : NaN;
  if (!Number.isFinite(charge) || charge <= 0) return { ok: false, status: 400, error: 'Enter a charge greater than zero kg.' };
  if (charge > MAX_CHARGE_KG) return { ok: false, status: 400, error: `A charge cannot exceed ${MAX_CHARGE_KG.toLocaleString('en-GB')} kg.` };
  if (input.photoCount < 1) return { ok: false, status: 400, error: 'Add at least one evidence photo of the installation.' };
  return { ok: true, refrigerantCode: code, chargeKg: Math.round(charge * 100) / 100 };
}
