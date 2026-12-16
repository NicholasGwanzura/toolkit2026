import { describe, expect, it } from 'vitest';
import { missingKycMessage, missingKycTypes, requiredKycTypes } from '@/lib/supplier-kyc';

describe('supplier KYC required documents', () => {
  it('requires three documents for ordinary suppliers', () => {
    expect(requiredKycTypes('distributor')).toEqual(['certificate_of_incorporation', 'tax_clearance', 'proof_of_address']);
  });

  it('also requires the import permit for importers only', () => {
    expect(requiredKycTypes('importer')).toContain('import_permit');
    expect(requiredKycTypes('wholesaler')).not.toContain('import_permit');
  });

  it('lists what is missing', () => {
    expect(missingKycTypes('importer', ['tax_clearance'])).toEqual(['certificate_of_incorporation', 'proof_of_address', 'import_permit']);
    expect(missingKycTypes('distributor', ['certificate_of_incorporation', 'tax_clearance', 'proof_of_address'])).toEqual([]);
  });

  it('says nothing when complete and names each missing document otherwise', () => {
    expect(missingKycMessage('distributor', ['certificate_of_incorporation', 'tax_clearance', 'proof_of_address'])).toBeNull();
    expect(missingKycMessage('importer', ['certificate_of_incorporation', 'tax_clearance', 'proof_of_address'])).toContain('Refrigerant Import Licence');
  });
});
