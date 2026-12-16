import { describe, expect, it } from 'vitest';
import { applicantKindFor, checkTwoStepAction, isTwoStepKind, waitingReason, type ApplicantKind, type TwoStepAction } from './two-step-review';

const base = { actorId: 'u1', recommenderId: 'u-admin', reason: 'Documents checked' };
const run = (action: TwoStepAction, over: Partial<Parameters<typeof checkTwoStepAction>[1]>) =>
  checkTwoStepAction(action, { kind: 'technician', role: 'org_admin', status: 'submitted', ...base, ...over });

describe('two-step kinds', () => {
  it('covers technician, supplier and contractor only', () => {
    expect(['technician', 'supplier', 'contractor'].every((k) => isTwoStepKind(k as ApplicantKind))).toBe(true);
    expect(['trainer', 'lecturer', 'student'].some((k) => isTwoStepKind(k as ApplicantKind))).toBe(false);
  });
  it('maps registration roles', () => {
    expect(applicantKindFor('registration_application', 'contractor')).toBe('contractor');
    expect(applicantKindFor('registration_application', 'trainer')).toBe('trainer');
    expect(applicantKindFor('registration_application', 'lecturer')).toBe('lecturer');
    expect(applicantKindFor('supplier_application')).toBe('supplier');
  });
});

describe('HEVACRAZ step', () => {
  it.each(['submitted', 'under-review'])('lets an admin recommend or reject a %s application', (status) => {
    expect(run('recommend', { status }).ok).toBe(true);
    expect(run('hevacrazReject', { status }).ok).toBe(true);
  });
  it('blocks NOU officers and other roles', () => {
    for (const role of ['nou_officer', 'technician', 'vendor']) {
      expect(run('recommend', { role })).toMatchObject({ ok: false, httpStatus: 403 });
      expect(run('hevacrazReject', { role })).toMatchObject({ ok: false, httpStatus: 403 });
    }
  });
  it('blocks once pending-nou or closed', () => {
    expect(run('recommend', { status: 'pending-nou' })).toMatchObject({ ok: false, httpStatus: 409 });
    expect(run('hevacrazReject', { status: 'pending-nou' })).toMatchObject({ ok: false, httpStatus: 409 });
    for (const status of ['approved', 'rejected']) expect(run('recommend', { status })).toMatchObject({ ok: false, httpStatus: 409 });
  });
  it('requires a reason', () => {
    expect(run('recommend', { reason: '  ' })).toMatchObject({ ok: false, httpStatus: 400 });
    expect(run('hevacrazReject', { reason: null })).toMatchObject({ ok: false, httpStatus: 400 });
  });
});

describe('NOU step', () => {
  const nou = { role: 'nou_officer', status: 'pending-nou' };
  it('lets a different officer approve, reject or return', () => {
    for (const a of ['nouApprove', 'nouReject', 'nouReturn'] as const) expect(run(a, nou).ok).toBe(true);
  });
  it('blocks the recommender from approving or rejecting', () => {
    expect(run('nouApprove', { ...nou, recommenderId: 'u1' })).toMatchObject({ ok: false, httpStatus: 409 });
    expect(run('nouReject', { ...nou, recommenderId: 'u1' })).toMatchObject({ ok: false, httpStatus: 409 });
  });
  it('blocks admins', () => {
    for (const a of ['nouApprove', 'nouReject', 'nouReturn'] as const) expect(run(a, { ...nou, role: 'org_admin' })).toMatchObject({ ok: false, httpStatus: 403 });
  });
  it('blocks anything not pending-nou', () => {
    for (const status of ['submitted', 'under-review', 'approved', 'rejected']) {
      expect(run('nouApprove', { ...nou, status })).toMatchObject({ ok: false, httpStatus: 409 });
    }
  });
  it('requires a reason or return note', () => {
    for (const a of ['nouApprove', 'nouReject', 'nouReturn'] as const) expect(run(a, { ...nou, reason: '' })).toMatchObject({ ok: false, httpStatus: 400 });
  });
});

describe('single-step kinds', () => {
  it.each(['trainer', 'lecturer', 'student'] as const)('%s never goes through the two-step actions', (kind) => {
    for (const a of ['recommend', 'hevacrazReject', 'nouApprove', 'nouReject', 'nouReturn'] as const) {
      expect(run(a, { kind, role: a.startsWith('nou') ? 'nou_officer' : 'org_admin', status: a.startsWith('nou') ? 'pending-nou' : 'submitted' }).ok).toBe(false);
    }
  });
});

describe('waitingReason', () => {
  it('describes each state', () => {
    expect(waitingReason('technician', { status: 'submitted' })).toBe('Waiting for HEVACRAZ review.');
    expect(waitingReason('technician', { status: 'submitted', emailUnconfirmed: true })).toMatch(/Email not confirmed/);
    expect(waitingReason('technician', { status: 'under-review', nouReturnNote: 'Check licence' })).toBe('Returned by NOU: Check licence');
    expect(waitingReason('supplier', { status: 'pending-nou', hevacrazRecommendedBy: 'Ana', hevacrazRecommendedAt: '2026-12-01T10:00:00Z' }))
      .toBe('Recommended by Ana on 2026-12-01. Waiting for final approval from the National Ozone Unit.');
    expect(waitingReason('trainer', { status: 'under-review', nouReturnNote: 'x' })).toBe('Waiting for HEVACRAZ review.');
  });
});
