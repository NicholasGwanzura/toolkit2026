// The company documents (KYC) a supplier uploads when registering. Client-safe and pure.

export const KYC_DOC_TYPES = ['certificate_of_incorporation', 'tax_clearance', 'proof_of_address', 'import_permit'] as const;
export type KycDocType = (typeof KYC_DOC_TYPES)[number];

export const KYC_LABELS: Record<KycDocType, string> = {
  certificate_of_incorporation: 'Certificate of Incorporation',
  tax_clearance: 'ZIMRA Tax Clearance (ITF263)',
  proof_of_address: 'Proof of Business Address',
  import_permit: 'Refrigerant Import Licence / Permit',
};

export const KYC_HINTS: Record<KycDocType, string> = {
  certificate_of_incorporation: 'Issued by the Registrar of Companies.',
  tax_clearance: 'Current ZIMRA tax clearance, form ITF263, for the TIN Number above.',
  proof_of_address: 'A utility bill, lease or rates statement for the business premises.',
  import_permit: 'Required for importers. Optional for other supplier types.',
};

export const isKycDocType = (value: string): value is KycDocType => (KYC_DOC_TYPES as readonly string[]).includes(value);

/** Which document types must be supplied for this supplier type. */
export function requiredKycTypes(supplierType: string): KycDocType[] {
  const base: KycDocType[] = ['certificate_of_incorporation', 'tax_clearance', 'proof_of_address'];
  return supplierType === 'importer' ? [...base, 'import_permit'] : base;
}

/** The required types that are not among `present`. */
export function missingKycTypes(supplierType: string, present: readonly string[]): KycDocType[] {
  return requiredKycTypes(supplierType).filter((type) => !present.includes(type));
}

/** One message naming every missing document, or null when the set is complete. */
export function missingKycMessage(supplierType: string, present: readonly string[]): string | null {
  const missing = missingKycTypes(supplierType, present);
  if (missing.length === 0) return null;
  return `Upload the missing company documents: ${missing.map((type) => KYC_LABELS[type]).join(', ')}.`;
}

/** Form-field name used for a KYC file in the multipart sign-up request. */
export const kycFieldName = (type: KycDocType) => `kyc_${type}`;
