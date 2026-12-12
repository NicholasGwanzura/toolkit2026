import { describe, expect, it } from 'vitest';
import { certificateBlockedReason } from './certificate-eligibility';

const NOW = new Date('2026-12-11T10:00:00Z');

describe('certificateBlockedReason', () => {
  it('allows an active technician who is in date, including on the last day', () => {
    expect(certificateBlockedReason({ status: 'active', expiryDate: '2027-01-01' }, NOW)).toBeNull();
    expect(certificateBlockedReason({ status: 'active', expiryDate: '2026-12-11' }, NOW)).toBeNull();
  });
  it('blocks every other status', () => {
    for (const status of ['suspended', 'inactive', 'pending']) {
      expect(certificateBlockedReason({ status, expiryDate: '2027-01-01' }, NOW), status).toContain(status);
    }
  });
  it('uses the Harare end of day, and blocks a registration with no expiry date', () => {
    expect(certificateBlockedReason({ status: 'active', expiryDate: '2026-12-11' }, new Date('2026-12-11T21:59:59Z'))).toBeNull();
    expect(certificateBlockedReason({ status: 'active', expiryDate: '2026-12-11' }, new Date('2026-12-11T22:00:01Z'))).toContain('expired');
    expect(certificateBlockedReason({ status: 'active', expiryDate: '' }, NOW)).toContain('no registration expiry');
  });
  it('blocks an expired registration', () => {
    expect(certificateBlockedReason({ status: 'active', expiryDate: '2026-12-10' }, NOW)).toContain('expired');
  });
});
