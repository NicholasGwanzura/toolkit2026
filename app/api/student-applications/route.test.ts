import { describe, expect, it, vi } from 'vitest';

vi.mock('@/db/client', () => ({ db: {} }));
vi.mock('@/lib/server/rate-limit', () => ({ checkRateLimit: async () => true, getClientIp: () => '1.1.1.1' }));
vi.mock('@/lib/signup-config', () => ({ SELF_SIGNUP_OPEN: { student: true } }));
vi.mock('@/lib/server/auth', () => ({ requireRole: async () => ({}) }));

import { POST } from './route';

const payload = JSON.stringify({ firstName: 'A', lastName: 'B', email: 'a@b.test', phone: '1', polytech: 'Harare Polytechnic', fieldOfStudy: 'HVAC-R / Refrigeration', studentIdNumber: '1', enrolmentYear: 2025, province: 'Harare', password: 'longenough1' });

describe('student registration needs the ID document', () => {
  it('rejects a JSON-only submission', async () => {
    const res = await POST(new Request('http://x', { method: 'POST', body: payload, headers: { 'content-type': 'application/json' } }));
    expect(res.status).toBe(400);
  });
  it('rejects a form with no file', async () => {
    const form = new FormData();
    form.set('payload', payload);
    const res = await POST(new Request('http://x', { method: 'POST', body: form }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toMatch(/student ID/i);
  });
  it('rejects an over-size or wrong-type file', async () => {
    const form = new FormData();
    form.set('payload', payload);
    form.set('student_id_document', new File(['x'], 'id.gif', { type: 'image/gif' }));
    expect((await POST(new Request('http://x', { method: 'POST', body: form }))).status).toBe(400);
  });
});
