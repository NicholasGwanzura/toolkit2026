import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import {
  registrationApplications,
  studentApplications,
  supplierApplications,
  technicianApplications,
} from '@/db/schema/index';
import { APPLICANT_ROLES, type ApplicantRole } from '@/lib/application-roles';
import { SITE_URL } from '@/lib/site-url';
import { professionalDetails, studentDetails, supplierDetails, technicianDetails, type DetailRow } from '@/lib/application-details';
import { recordAuditEvent } from '@/lib/server/audit';
import { checkDecisionAllowed, OPEN_STATUSES, type ReviewAction } from '@/lib/server/application-rules';
import {
  consumeEmailVerification,
  createEmailVerification,
  isVerificationPending,
  type ApplicationEntityType,
} from '@/lib/server/email-verification';
import {
  sendApplicationReceivedEmail,
  sendApplicationRejectedEmail,
  sendApprovalEmail,
  sendVerificationEmail,
} from '@/lib/server/email';
import { notifyAdminsOfNewApplication } from '@/lib/server/notify-admins';
import { notifyRole, notifyUserByEmail } from '@/lib/server/notifications';
import { notificationTemplates } from '@/lib/notification-templates';
import { VERIFICATION_TTL_HOURS, type VerificationState } from '@/lib/server/verification-token';
import { logAndIgnore } from '@/lib/server/log-error';

export interface ApplicationIdentity {
  entityType: ApplicationEntityType;
  entityId: string;
  role: ApplicantRole;
  name: string;
  email: string;
}

const ENTITY_ROLE: Record<Exclude<ApplicationEntityType, 'registration_application'>, ApplicantRole> = {
  technician_application: 'technician',
  student_application: 'student',
  supplier_application: 'supplier',
};

/** Looks up who an application belongs to, whatever table it lives in. */
export async function describeApplication(
  entityType: ApplicationEntityType,
  entityId: string,
): Promise<(ApplicationIdentity & { status: string; details: DetailRow[] }) | null> {
  if (entityType === 'technician_application') {
    const [row] = await db.select().from(technicianApplications).where(eq(technicianApplications.id, entityId)).limit(1);
    return row ? { entityType, entityId, role: ENTITY_ROLE[entityType], name: row.name, email: row.email, status: row.status, details: technicianDetails(row) } : null;
  }
  if (entityType === 'student_application') {
    const [row] = await db.select().from(studentApplications).where(eq(studentApplications.id, entityId)).limit(1);
    return row
      ? { entityType, entityId, role: ENTITY_ROLE[entityType], name: `${row.firstName} ${row.lastName}`.trim(), email: row.email, status: row.status, details: studentDetails(row) }
      : null;
  }
  if (entityType === 'supplier_application') {
    const [row] = await db.select().from(supplierApplications).where(eq(supplierApplications.id, entityId)).limit(1);
    return row ? { entityType, entityId, role: ENTITY_ROLE[entityType], name: row.contactName, email: row.email, status: row.status, details: supplierDetails(row) } : null;
  }
  const [row] = await db.select().from(registrationApplications).where(eq(registrationApplications.id, entityId)).limit(1);
  return row
    ? { entityType, entityId, role: row.role, name: `${row.firstName} ${row.lastName}`.trim(), email: row.email, status: row.status, details: professionalDetails(row) }
    : null;
}

/** What to record about an application email, so the Email Activity page can link back to it. */
function logFor(identity: Pick<ApplicationIdentity, 'entityType' | 'entityId' | 'name'>) {
  return { entityType: identity.entityType, entityId: identity.entityId, label: identity.name };
}

/**
 * Creates a fresh confirmation link and emails it to the applicant. Used for the first send and
 * for "send me the link again". Never throws, so a mail problem cannot fail a signup.
 */
async function sendConfirmationLink(identity: ApplicationIdentity): Promise<void> {
  try {
    const token = await createEmailVerification({
      entityType: identity.entityType,
      entityId: identity.entityId,
      email: identity.email,
    });
    const verifyUrl = `${SITE_URL}/verify-email?token=${encodeURIComponent(token)}`;
    await sendVerificationEmail({
      email: identity.email,
      name: identity.name,
      role: identity.role,
      verifyUrl,
      hours: VERIFICATION_TTL_HOURS,
      log: logFor(identity),
    });
  } catch (err) {
    console.error('[application-flow] could not send the confirmation link:', err instanceof Error ? err.message : err);
  }
}

/**
 * Called right after a self-registration is saved. The applicant is emailed straight away (a
 * confirmation that we received the application, with a link to confirm their address) and every
 * administrator is emailed that a new application is waiting. Never throws.
 */
export async function startApplicantVerification(identity: ApplicationIdentity): Promise<void> {
  await sendConfirmationLink(identity);
  await recordAuditEvent({
    entityType: identity.entityType,
    entityId: identity.entityId,
    action: 'submitted',
    newStatus: 'submitted',
    performedBy: identity.name,
    performedByRole: 'applicant',
  }).catch(logAndIgnore('application submitted audit'));

  try {
    const described = await describeApplication(identity.entityType, identity.entityId);
    await notifyAdminsOfNewApplication({
      applicantName: identity.name,
      applicantEmail: identity.email,
      roleLabel: APPLICANT_ROLES[identity.role].label,
      reviewPath: `${SITE_URL}/admin/applications`,
      details: described?.details ?? [],
      emailConfirmed: false,
      entityType: identity.entityType,
      entityId: identity.entityId,
    });
  } catch (err) {
    console.error('[application-flow] could not alert administrators:', err instanceof Error ? err.message : err);
  }
}

export interface VerificationOutcome {
  state: VerificationState;
  role?: ApplicantRole;
}

/**
 * Handles a clicked confirmation link. The first time it succeeds, the applicant gets an
 * "in review" email. Administrators already have the application: the Applications page and its
 * badge switch it to "ready to review", so they are not emailed a second time.
 */
export async function completeApplicantVerification(token: string): Promise<VerificationOutcome> {
  const result = await consumeEmailVerification(token);
  if (!result.entityType || !result.entityId) return { state: result.state };

  const identity = await describeApplication(result.entityType, result.entityId);
  if (!identity) return { state: 'invalid' };

  if (result.state === 'verified') {
    await sendApplicationReceivedEmail({ email: identity.email, name: identity.name, role: identity.role, log: logFor(identity) });
    await recordAuditEvent({
      entityType: identity.entityType,
      entityId: identity.entityId,
      action: 'email_confirmed',
      performedBy: identity.name,
      performedByRole: 'applicant',
    }).catch(logAndIgnore('application email-confirmed audit'));
  }
  return { state: result.state, role: identity.role };
}

/** Sends a fresh confirmation link for an application that is still waiting on its email check. */
export async function resendApplicantVerification(entityType: ApplicationEntityType, entityId: string): Promise<boolean> {
  const identity = await describeApplication(entityType, entityId);
  if (!identity || !OPEN_STATUSES.includes(identity.status)) return false;
  if (!(await isVerificationPending(entityType, entityId))) return false;
  await sendConfirmationLink(identity);
  return true;
}

/** Why a decision cannot go ahead (wrong status, unconfirmed email), or null. */
export async function reviewBlockedReason(
  entityType: ApplicationEntityType,
  entityId: string,
  status: string,
  action: ReviewAction,
): Promise<string | null> {
  const emailUnconfirmed = action === 'approve' || action === 'recommend' ? await isVerificationPending(entityType, entityId) : false;
  return checkDecisionAllowed({ status, action, emailUnconfirmed });
}

/** Emails the applicant and records the decision. Best-effort: never blocks the approval. */
export async function afterApplicationApproved(identity: ApplicationIdentity, reviewer: { name: string; role: string }, previousStatus: string, reason?: string): Promise<void> {
  await sendApprovalEmail({ email: identity.email, name: identity.name, role: identity.role, log: logFor(identity) });
  await notifyUserByEmail(identity.email, notificationTemplates.welcome(APPLICANT_ROLES[identity.role].label));
  await recordAuditEvent({
    entityType: identity.entityType,
    entityId: identity.entityId,
    action: 'approved',
    previousStatus,
    newStatus: 'approved',
    performedBy: reviewer.name,
    performedByRole: reviewer.role,
    notes: reason,
  }).catch(logAndIgnore('application approved audit'));
}

/**
 * `applicantMessage` is the only text that reaches the applicant. `internalNote` is stored for
 * admins and is never put in an email.
 */
export async function afterApplicationRejected(
  identity: ApplicationIdentity,
  reviewer: { name: string; role: string },
  previousStatus: string,
  notes: { applicantMessage?: string; internalNote?: string },
): Promise<void> {
  await sendApplicationRejectedEmail({
    email: identity.email,
    name: identity.name,
    role: identity.role,
    applicantMessage: notes.applicantMessage?.trim() || undefined,
    log: logFor(identity),
  });
  await recordAuditEvent({
    entityType: identity.entityType,
    entityId: identity.entityId,
    action: 'rejected',
    previousStatus,
    newStatus: 'rejected',
    performedBy: reviewer.name,
    performedByRole: reviewer.role,
    notes: notes.internalNote,
  }).catch(logAndIgnore('application rejected audit'));
}

/** HEVACRAZ recommended an application: tell the NOU officers and record it. Best-effort. */
export async function afterApplicationRecommended(identity: ApplicationIdentity, reviewer: { name: string; role: string }, previousStatus: string, reason: string): Promise<void> {
  await notifyRole('nou_officer', notificationTemplates.applicationRecommended(identity.name, APPLICANT_ROLES[identity.role].label, reviewer.name));
  await recordAuditEvent({
    entityType: identity.entityType,
    entityId: identity.entityId,
    action: 'hevacraz_recommended',
    previousStatus,
    newStatus: 'pending-nou',
    performedBy: reviewer.name,
    performedByRole: reviewer.role,
    notes: reason,
  }).catch(logAndIgnore('application recommended audit'));
}

/** NOU sent an application back to HEVACRAZ: tell the admins and record it. Best-effort. */
export async function afterApplicationReturned(identity: ApplicationIdentity, reviewer: { name: string; role: string }, note: string): Promise<void> {
  await notifyRole('org_admin', notificationTemplates.applicationReturned(identity.name, APPLICANT_ROLES[identity.role].label, note));
  await recordAuditEvent({
    entityType: identity.entityType,
    entityId: identity.entityId,
    action: 'nou_returned',
    previousStatus: 'pending-nou',
    newStatus: 'under-review',
    performedBy: reviewer.name,
    performedByRole: reviewer.role,
    notes: note,
  }).catch(logAndIgnore('application returned audit'));
}
