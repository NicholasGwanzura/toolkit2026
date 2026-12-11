import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ role: 'vendor', approved: true }));

const row = {
  id: 't1', name: 'Test Tech', nationalId: '00-0000000X00', registrationNumber: 'REG-1', region: 'Harare',
  province: 'Harare', district: 'Harare', contactNumber: '+263 70 000 0000', email: 'tech@example.test',
  specialization: 'Air Conditioning', technicianSkills: 'servicing', certifications: [],
  trainingHistory: [{ title: 'Course' }], employmentStatus: 'employed', employer: 'Example Cooling',
  refrigerantsHandled: [], supplierId: 's1', registrationDate: '2026-01-01', expiryDate: '2027-01-01',
  status: 'active', lastRenewalDate: null, nextRenewalDate: null, qrToken: 'secret-qr', photoKey: 'photo',
  surveyData: { gps: 'x' },
};

vi.mock('@/db/client', () => ({
  db: { select: () => ({ from: () => ({ where: () => ({ orderBy: () => ({ limit: async () => [row] }) }) }) }) },
}));
vi.mock('@/lib/server/auth', () => ({
  requireRole: async (_req: Request, allowed: string[]) => {
    if (!allowed.includes(state.role)) throw new Response('Forbidden', { status: 403 });
    return { role: state.role, email: 'caller@example.test' };
  },
}));
vi.mock('@/lib/server/supplier-access', () => ({
  requireApprovedSupplier: async () => {
    if (!state.approved) throw new Response('Not approved', { status: 403 });
    return { role: 'vendor', email: 'caller@example.test' };
  },
}));

import { GET, POST } from '@/app/api/technicians/route';

const get = () => GET(new Request('http://localhost/api/technicians'));

describe('supplier access to the technician registry', () => {
  beforeEach(() => {
    state.role = 'vendor';
    state.approved = true;
  });

  it('gives an approved supplier the public view only', async () => {
    const res = await get();
    expect(res.status).toBe(200);
    const [technician] = await res.json();
    expect(technician).toMatchObject({ id: 't1', name: 'Test Tech', registrationNumber: 'REG-1', employer: 'Example Cooling', status: 'active' });
    expect(technician).toMatchObject({ nationalId: '', contactNumber: '', trainingHistory: [] });
    for (const key of ['email', 'surveyData', 'photoUrl', 'photoKey', 'qrToken', 'supplierId', 'technicianSkills']) {
      expect(technician).not.toHaveProperty(key);
    }
  });

  it('refuses a supplier who is not approved', async () => {
    state.approved = false;
    expect((await get()).status).toBe(403);
  });

  it('does not let a supplier add technicians', async () => {
    const res = await POST(new Request('http://localhost/api/technicians', { method: 'POST', body: '{}' }));
    expect(res.status).toBe(403);
  });
});
