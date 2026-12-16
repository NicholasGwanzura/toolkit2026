import { describe, expect, it } from 'vitest';
import { canModifySession, canSeeSession, changedReapprovalFields, initialStatusFor, ownsSession, statusAfterEdit } from './training-approval';

const trainer = { id: 't1', role: 'trainer', email: 'a@x.zw' };
const other = { id: 't2', role: 'trainer', email: 'b@x.zw' };
const admin = { id: 'a1', role: 'org_admin', email: 'h@x.zw' };
const row = (status: string, createdBy: string | null = 't1') => ({ status, createdBy, trainerEmail: 'a@x.zw' });

describe('initialStatusFor', () => {
  it('holds trainer and lecturer sessions for approval', () => {
    expect(initialStatusFor('trainer')).toBe('pending_approval');
    expect(initialStatusFor('lecturer')).toBe('pending_approval');
  });
  it('lets org_admin sessions go straight to the calendar', () => {
    expect(initialStatusFor('org_admin')).toBe('scheduled');
  });
});

describe('statusAfterEdit', () => {
  it('sends an approved session back when a material field changed', () => {
    expect(statusAfterEdit('scheduled', 'trainer', true)).toEqual({ status: 'pending_approval', sentBackForApproval: true });
    expect(statusAfterEdit('open', 'trainer', true).status).toBe('pending_approval');
  });
  it('keeps an approved session approved when nothing material changed', () => {
    expect(statusAfterEdit('scheduled', 'trainer', false).status).toBe('scheduled');
  });
  it('resubmits a rejected session and leaves a pending one pending', () => {
    expect(statusAfterEdit('rejected', 'trainer', false).status).toBe('pending_approval');
    expect(statusAfterEdit('pending_approval', 'trainer', true)).toEqual({ status: 'pending_approval', sentBackForApproval: false });
  });
  it('never changes status for HEVACRAZ edits', () => {
    expect(statusAfterEdit('scheduled', 'org_admin', true).status).toBe('scheduled');
  });
});

describe('changedReapprovalFields', () => {
  const base = { title: 'T', startDate: new Date('2026-11-02T08:00:00Z'), endDate: new Date('2026-11-03T08:00:00Z'), venue: 'V', feeUsd: 100, seats: 10 };
  it('detects schedule, venue, fee, seats and title changes', () => {
    expect(changedReapprovalFields(base, { ...base })).toEqual([]);
    expect(changedReapprovalFields(base, { ...base, startDate: new Date('2026-11-04T08:00:00Z') })).toEqual(['startDate']);
    expect(changedReapprovalFields(base, { ...base, venue: 'W', feeUsd: 90, seats: 11, title: 'U' }).sort()).toEqual(['feeUsd', 'seats', 'title', 'venue']);
  });
});

describe('ownership', () => {
  it('uses created_by when present', () => {
    expect(ownsSession(row('scheduled'), trainer)).toBe(true);
    expect(ownsSession(row('scheduled'), other)).toBe(false);
  });
  it('falls back to trainer email for older rows', () => {
    expect(ownsSession(row('scheduled', null), trainer)).toBe(true);
    expect(ownsSession(row('scheduled', null), other)).toBe(false);
  });
  it('lets trainers modify only their own sessions', () => {
    expect(canModifySession(row('scheduled'), trainer)).toBe(true);
    expect(canModifySession(row('scheduled'), other)).toBe(false);
    expect(canModifySession(row('scheduled'), admin)).toBe(true);
  });
});

describe('canSeeSession', () => {
  it('shows approved sessions to everyone', () => {
    for (const status of ['scheduled', 'open', 'full', 'completed']) expect(canSeeSession(row(status), null)).toBe(true);
  });
  it('hides pending and rejected from the public and other trainers', () => {
    for (const status of ['pending_approval', 'rejected']) {
      expect(canSeeSession(row(status), null)).toBe(false);
      expect(canSeeSession(row(status), other)).toBe(false);
    }
  });
  it('shows a trainer their own pending and rejected sessions, and admin everything', () => {
    expect(canSeeSession(row('pending_approval'), trainer)).toBe(true);
    expect(canSeeSession(row('rejected'), trainer)).toBe(true);
    expect(canSeeSession(row('pending_approval'), admin)).toBe(true);
  });
});
