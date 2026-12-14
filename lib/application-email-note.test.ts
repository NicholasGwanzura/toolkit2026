import { describe, expect, it } from 'vitest';
import { lastEmailNote } from './application-email-note';

describe('lastEmailNote', () => {
  it('says nothing when no email is logged', () => {
    expect(lastEmailNote(undefined)).toBeNull();
  });
  it('flags a bounce as a problem', () => {
    expect(lastEmailNote({ status: 'bounced', sentAt: '2026-10-28T10:30:00Z' })).toEqual({ text: 'Last email bounced 28 Oct 2026', problem: true });
  });
  it('reports a delivered email without a problem flag', () => {
    expect(lastEmailNote({ status: 'delivered', sentAt: '2026-10-28T10:30:00Z' })).toEqual({ text: 'Last email delivered 28 Oct 2026', problem: false });
  });
});
