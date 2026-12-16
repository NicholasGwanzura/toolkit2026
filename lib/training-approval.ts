// Approval rules for training sessions. Pure: used by the routes, the UI and the tests.
// Trainers plan trainings; HEVACRAZ (org_admin) approves everything before it goes live.

export type TrainingStatus =
  | 'pending_approval'
  | 'rejected'
  | 'scheduled'
  | 'open'
  | 'full'
  | 'completed'
  | 'cancelled';

/** Statuses the public schedule, calendars and learners may see. */
export const APPROVED_STATUSES: readonly TrainingStatus[] = ['scheduled', 'open', 'full', 'completed'];
/** Approved sessions that are still live: editing one of these sends it back for approval. */
const LIVE_STATUSES: readonly TrainingStatus[] = ['scheduled', 'open', 'full'];

export const REAPPROVAL_FIELDS = ['title', 'startDate', 'endDate', 'venue', 'feeUsd', 'seats'] as const;
export type ReapprovalField = (typeof REAPPROVAL_FIELDS)[number];

export interface SessionOwnership {
  createdBy?: string | null;
  trainerEmail: string;
}

export interface TrainingCaller {
  id: string;
  role: string;
  email: string;
}

export function isApprovedStatus(status: string): boolean {
  return (APPROVED_STATUSES as readonly string[]).includes(status);
}

/** Status of a newly planned session: HEVACRAZ plans go straight to the calendar, everyone else waits. */
export function initialStatusFor(role: string): 'scheduled' | 'pending_approval' {
  return role === 'org_admin' ? 'scheduled' : 'pending_approval';
}

/** Owner by created_by, falling back to trainer email for rows created before approvals existed. */
export function ownsSession(row: SessionOwnership, caller: Pick<TrainingCaller, 'id' | 'email'>): boolean {
  if (row.createdBy) return row.createdBy === caller.id;
  return row.trainerEmail.toLowerCase() === caller.email.toLowerCase();
}

export function canModifySession(row: SessionOwnership, caller: TrainingCaller): boolean {
  if (caller.role === 'org_admin') return true;
  if (caller.role !== 'trainer' && caller.role !== 'lecturer') return false;
  return ownsSession(row, caller);
}

/** Visibility filter: org_admin sees all; trainers also see their own unapproved ones; everyone else approved only. */
export function canSeeSession(row: SessionOwnership & { status: string }, caller: TrainingCaller | null): boolean {
  if (isApprovedStatus(row.status)) return true;
  if (!caller) return false;
  if (caller.role === 'org_admin') return true;
  if ((caller.role === 'trainer' || caller.role === 'lecturer') && ownsSession(row, caller)) return true;
  return false;
}

export function changedReapprovalFields(
  before: Record<ReapprovalField, unknown>,
  after: Record<ReapprovalField, unknown>,
): ReapprovalField[] {
  const norm = (value: unknown) => (value instanceof Date ? value.getTime() : typeof value === 'string' ? value.trim() : Number(value) === value ? value : String(value));
  return REAPPROVAL_FIELDS.filter((field) => norm(before[field]) !== norm(after[field]));
}

export interface EditOutcome {
  status: TrainingStatus;
  /** True when an approved session was changed and must be approved again. */
  sentBackForApproval: boolean;
}

/**
 * Status after an edit. HEVACRAZ edits never change status. For a trainer: an approved session with a
 * material change returns to pending_approval; a rejected one is resubmitted; a pending one stays pending.
 */
export function statusAfterEdit(currentStatus: string, callerRole: string, materialChange: boolean): EditOutcome {
  const current = currentStatus as TrainingStatus;
  if (callerRole === 'org_admin') return { status: current, sentBackForApproval: false };
  if (current === 'pending_approval') return { status: 'pending_approval', sentBackForApproval: false };
  if (current === 'rejected') return { status: 'pending_approval', sentBackForApproval: false };
  if ((LIVE_STATUSES as readonly string[]).includes(current) && materialChange) {
    return { status: 'pending_approval', sentBackForApproval: true };
  }
  return { status: current, sentBackForApproval: false };
}

export function canReview(status: string): boolean {
  return status === 'pending_approval';
}

export function approvalLabel(status: string): string {
  switch (status) {
    case 'pending_approval': return 'Awaiting HEVACRAZ Approval';
    case 'rejected': return 'Rejected';
    case 'cancelled': return 'Cancelled';
    default: return 'Approved';
  }
}
