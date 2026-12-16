import { describe, expect, it } from 'vitest';
import type { technicians } from '@/db/schema/index';
import { toPublicLookupTechnician } from './public-technician';

const row = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Tendai Moyo',
  nationalId: '63-123456-A-63',
  registrationNumber: 'ZIM/TECH/2023/001',
  region: 'Harare',
  province: 'Harare',
  district: 'Mbare',
  contactNumber: '+263771234567',
  email: 'tendai@example.test',
  specialization: 'Air conditioning',
  certifications: [
    { name: 'Refrigerant Handling Class A', certificateNumber: 'HEV-SECRET1', status: 'valid', expiryDate: '2099-01-01', issuingBody: 'HEVACRAZ' },
    { name: 'Old Course', certificateNumber: 'HEV-SECRET2', status: 'expired', expiryDate: '2020-01-01' },
  ],
  employmentStatus: 'employed',
  employer: 'Cold Chain Ltd',
  refrigerantsHandled: ['R-290'],
  registrationDate: '2023-01-01',
  expiryDate: '2027-01-01',
  status: 'active',
  qrToken: 'qr-secret',
} as unknown as typeof technicians.$inferSelect;

describe('toPublicLookupTechnician sectors', () => {
  it('defaults to no sectors and de-duplicates the ones given', () => {
    expect(toPublicLookupTechnician(row).sectors).toEqual([]);
    expect(toPublicLookupTechnician(row, ['commercial', 'commercial', 'industrial']).sectors).toEqual(['commercial', 'industrial']);
  });
});

describe('toPublicLookupTechnician sub-sector and service', () => {
  it('returns the stored specialisation and a service label', () => {
    expect(toPublicLookupTechnician(row)).toMatchObject({ subSector: 'Air conditioning', service: 'Not recorded' });
    const withSkills = { ...row, technicianSkills: 'both', specialization: '' } as typeof row;
    expect(toPublicLookupTechnician(withSkills)).toMatchObject({ subSector: '', service: 'Both Local Assembly, Installation and Servicing' });
  });
});

describe('toPublicLookupTechnician', () => {
  const output = toPublicLookupTechnician(row);
  const text = JSON.stringify(output);

  it('returns only name, number, province, status, expiry and licence classes', () => {
    expect(Object.keys(output).sort()).toEqual(['expiryDate', 'id', 'licenceClasses', 'name', 'province', 'registrationNumber', 'sectors', 'service', 'status', 'subSector']);
    expect(output).toMatchObject({ name: 'Tendai Moyo', registrationNumber: 'ZIM/TECH/2023/001', province: 'Harare', status: 'active', expiryDate: '2027-01-01' });
  });

  it('leaks no employer, district, contact details, ID numbers, tokens or certificate numbers', () => {
    for (const secret of ['Cold Chain', 'Mbare', '+263771234567', 'tendai@example.test', '63-123456', 'HEV-SECRET', 'qr-secret', '2023-01-01']) {
      expect(text).not.toContain(secret);
    }
  });

  it('lists the licence classes still held, without certificate numbers', () => {
    expect(output.licenceClasses).toEqual(['Refrigerant Handling Class A']);
  });
});
