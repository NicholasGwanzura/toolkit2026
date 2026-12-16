// Two-step approval rules: HEVACRAZ recommends, the National Ozone Unit (NOU) decides.
// Pure, so every allowed and denied transition can be tested without a database.
//
// submitted | under-review --recommend--> pending-nou --nouApprove--> approved
//                          --hevacrazReject--> rejected     pending-nou --nouReject--> rejected
//                          pending-nou --nouReturn (note)--> under-review

import { isReasonValid, MIN_REASON_LENGTH } from '@/lib/review-modal';
import { OPEN_STATUSES, PRE_NOU_STATUSES, PENDING_NOU } from '@/lib/server/application-rules';

/** What kind of applicant this is. Trainer and lecturer stay single-step (HEVACRAZ only). */
export type ApplicantKind = 'technician' | 'supplier' | 'contractor' | 'trainer' | 'lecturer' | 'student';

export type TwoStepAction = 'recommend' | 'hevacrazReject' | 'nouApprove' | 'nouReject' | 'nouReturn';

export const TWO_STEP_KINDS: readonly ApplicantKind[] = ['technician', 'supplier', 'contractor'];

export function isTwoStepKind(kind: ApplicantKind): boolean {
  return TWO_STEP_KINDS.includes(kind);
}

/** Maps an application table (and, for registrations, the applicant role) to its kind. */
export function applicantKindFor(entityType: 'technician_application' | 'supplier_application' | 'registration_application' | 'student_application', role?: string): ApplicantKind {
  if (entityType === 'technician_application') return 'technician';
  if (entityType === 'supplier_application') return 'supplier';
  if (entityType === 'student_application') return 'student';
  return role === 'contractor' ? 'contractor' : role === 'lecturer' ? 'lecturer' : 'trainer';
}

export interface TwoStepInput {
  kind: ApplicantKind;
  /** The acting user's role. */
  role: string;
  status: string;
  actorId: string;
  /** Who recommended the application, when it was recommended. */
  recommenderId?: string | null;
  /** The reviewer's reason (or return note). Required for every action. */
  reason?: string | null;
}

export type TwoStepDecision = { ok: true } | { ok: false; httpStatus: 403 | 409 | 400; message: string };

const deny = (httpStatus: 403 | 409 | 400, message: string): TwoStepDecision => ({ ok: false, httpStatus, message });
const allow: TwoStepDecision = { ok: true };

/** Whether the given action is allowed. `ok: false` carries the HTTP status and a clear message. */
export function checkTwoStepAction(action: TwoStepAction, input: TwoStepInput): TwoStepDecision {
  if (!isTwoStepKind(input.kind)) {
    return deny(409, `${input.kind} applications are approved in one step by HEVACRAZ and do not go to the National Ozone Unit.`);
  }

  if (action === 'recommend' || action === 'hevacrazReject') {
    if (input.role !== 'org_admin') return deny(403, 'Only HEVACRAZ administrators can do this.');
    if (input.status === PENDING_NOU) return deny(409, 'This application is already with the National Ozone Unit for final approval.');
    if (!PRE_NOU_STATUSES.includes(input.status)) {
      return deny(409, `A ${input.status} application cannot be ${action === 'recommend' ? 'recommended' : 'rejected'}.`);
    }
    return needReason(input, 'Add a reason for this decision.');
  }

  // NOU actions
  if (input.role !== 'nou_officer') return deny(403, 'Only National Ozone Unit officers can do this.');
  if (input.status !== PENDING_NOU) {
    return deny(409, input.status === 'submitted' || input.status === 'under-review'
      ? 'HEVACRAZ has not recommended this application yet.'
      : `A ${input.status} application cannot be decided again.`);
  }
  if (action === 'nouReturn') {
    return needReason(input, 'Add a note so HEVACRAZ knows what to look at again.');
  }
  if (input.recommenderId && input.recommenderId === input.actorId) {
    return deny(409, 'You recommended this application, so a different person must give the final decision.');
  }
  return needReason(input, 'Add a reason for this decision.');
}

function needReason(input: TwoStepInput, message: string): TwoStepDecision {
  return input.reason && isReasonValid(input.reason) ? allow : deny(400, `${message} (at least ${MIN_REASON_LENGTH} characters)`);
}

/** The statuses a row can be in for HEVACRAZ to act on it (an alias kept next to the rules). */
export const HEVACRAZ_ACTIONABLE_STATUSES = PRE_NOU_STATUSES;

export { OPEN_STATUSES };

export type SiteVisitOutcome = 'satisfactory' | 'issues-found' | 'failed';

/**
 * Supplier registrations need a recorded site visit before HEVACRAZ recommends them to the NOU.
 * `latestOutcome` is the outcome of the most recent visit, or null when none has been recorded.
 */
export function checkSiteVisitGate(latestOutcome: SiteVisitOutcome | null): TwoStepDecision {
  if (!latestOutcome) return deny(409, 'Record a site visit before recommending this supplier to NOU.');
  if (latestOutcome === 'failed') {
    return deny(409, 'The latest site visit failed. Record a new satisfactory visit, or reject this application.');
  }
  return allow;
}

export interface WaitingRow {
  status: string;
  /** Suppliers only: whether a site visit has been recorded. Leave undefined when not known or not applicable. */
  siteVisitRecorded?: boolean;
  emailUnconfirmed?: boolean;
  hevacrazRecommendedBy?: string | null;
  hevacrazRecommendedAt?: Date | string | null;
  nouReturnNote?: string | null;
}

const formatWhen = (value: Date | string): string => {
  const date = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

/** One line saying why an application is waiting and on whom. Safe to use in the browser. */
export function waitingReason(kind: ApplicantKind, row: WaitingRow): string {
  if (row.status === 'approved') return 'Approved.';
  if (row.status === 'rejected') return 'Rejected.';
  if (row.status === PENDING_NOU) {
    const by = row.hevacrazRecommendedBy ? ` by ${row.hevacrazRecommendedBy}` : '';
    const on = row.hevacrazRecommendedAt ? ` on ${formatWhen(row.hevacrazRecommendedAt)}` : '';
    return `Recommended${by}${on}. Waiting for final approval from the National Ozone Unit.`;
  }
  if (row.emailUnconfirmed) return 'Email not confirmed yet. The applicant has to confirm it before this can be approved.';
  if (!isTwoStepKind(kind)) return 'Waiting for HEVACRAZ review.';
  if (row.nouReturnNote && row.nouReturnNote.trim()) return `Returned by NOU: ${row.nouReturnNote.trim()}`;
  if (kind === 'supplier' && row.siteVisitRecorded === false) return "Why it's waiting: site visit not yet recorded";
  return 'Waiting for HEVACRAZ review.';
}
