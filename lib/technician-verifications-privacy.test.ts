import { describe, expect, it, vi } from 'vitest';

const row = {
  id: 't1', name: 'Test Tech', nationalId: '00-0000000X00', registrationNumber: 'REG-1', region: 'Harare',
  province: 'Harare', district: 'Harare', contactNumber: '+263 70 000 0000', email: 'tech@example.test',
  specialization: 'Air Conditioning', certifications: [], trainingHistory: [{ title: 'Course' }],
  employmentStatus: 'employed', employer: 'Example Cooling', refrigerantsHandled: [], supplierId: 's1',
  registrationDate: '2026-01-01', expiryDate: '2099-01-01', status: 'active', lastRenewalDate: null,
  nextRenewalDate: null, qrToken: 'secret-qr',
};

vi.mock('@/db/client', () => ({
  db: {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [row] }) }) }),
    insert: () => ({
      values: (v: Record<string, unknown>) => ({ returning: async () => [{ id: 'v1', ...v }] }),
    }),
  },
}));
vi.mock('@/lib/server/supplier-access', () => ({
  requireApprovedSupplier: async () => ({ id: 's1', name: 'Supplier', role: 'vendor' }),
}));

import { POST } from '@/app/api/technician-verifications/route';

describe('verify buyer lookup', () => {
  it.each(['reg_number', 'qr', 'name'])('does not expose ID or contact details (%s)', async (method) => {
    const res = await POST(new Request('http://localhost/api/technician-verifications', {
      method: 'POST',
      body: JSON.stringify({ method, query: 'Test', technicianId: '00000000-0000-4000-8000-000000000001' }),
    }));
    expect(res.status).toBe(201);
    const { technician, result } = await res.json();
    expect(result).toBe('valid');
    expect(technician).toMatchObject({ name: 'Test Tech', registrationNumber: 'REG-1', nationalId: '', contactNumber: '', trainingHistory: [] });
    for (const key of ['email', 'qrToken', 'supplierId']) expect(technician).not.toHaveProperty(key);
  });

  it('refuses a name lookup that does not say which technician was picked', async () => {
    const res = await POST(new Request('http://localhost/api/technician-verifications', {
      method: 'POST',
      body: JSON.stringify({ method: 'name', query: 'Test' }),
    }));
    expect(res.status).toBe(400);
  });
});
