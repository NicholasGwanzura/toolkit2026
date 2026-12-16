import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicianApplications, technicians, memberships, users } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { sendMembershipConfirmationEmail } from '@/lib/server/email';
import { afterApplicationApproved, reviewBlockedReason } from '@/lib/server/application-flow';
import { recordAuditEvent } from '@/lib/server/audit';
import { generateMembershipNumber } from '@/lib/server/membership-number';
import { provisionUserFromApplication, ProvisionConflictError } from '@/lib/server/provision-user';
import { logAndIgnore } from '@/lib/server/log-error';
import { checkTwoStepAction } from '@/lib/server/two-step-review';
import { checkTechnicianDuplicates } from '@/lib/server/technician-duplicates';

class AlreadyDecidedError extends Error {}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['nou_officer']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const [app] = await db
    .select()
    .from(technicianApplications)
    .where(eq(technicianApplications.id, id))
    .limit(1);
  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (app.status === 'approved' && app.approvedTechnicianId) {
    return NextResponse.json({
      id: app.id,
      status: app.status,
      approvedTechnicianId: app.approvedTechnicianId,
    });
  }
  const body = await req.json().catch(() => ({})) as { reason?: unknown };
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 2000) : '';
  const decision = checkTwoStepAction('nouApprove', {
    kind: 'technician', role: session.role, status: app.status, actorId: session.id, recommenderId: app.hevacrazRecommendedById, reason,
  });
  if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });

  const blocked = await reviewBlockedReason('technician_application', app.id, app.status, 'approve');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  // HEVACRAZ settled duplicates when recommending; check again in case the registry changed since.
  const duplicate = await checkTechnicianDuplicates(app, app.hevacrazLinkToExisting === true);
  if (duplicate.outcome === 'conflict') return NextResponse.json(duplicate.body, { status: 409 });
  if (duplicate.outcome === 'link') {
    return linkToExistingRecord({ app, existing: duplicate.existing, reviewer: { id: session.id, name: session.name, role: session.role }, reason });
  }

  const today = new Date();
  const expiry = new Date(today);
  expiry.setFullYear(today.getFullYear() + 2);

  const technicianId = randomUUID();
  const membershipId = randomUUID();
  const userId = randomUUID();
  const membershipNumber = await generateMembershipNumber();
  const membershipExpiry = `${today.getFullYear()}-12-31`;

  // Keep the account, registry record, application state, and membership atomic.
  try {
  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      id: userId, name: app.name, email: app.email, passwordHash: app.passwordHash,
      role: 'technician', region: app.region, status: 'active', isDemo: false,
    });
    await tx.insert(technicians).values({
      id: technicianId,
      name: app.name,
      nationalId: app.nationalId,
      registrationNumber: app.registrationNumber,
      region: app.region,
      province: app.province,
      district: app.district,
      contactNumber: app.contactNumber,
      email: app.email,
      specialization: app.specialization,
      technicianSkills: app.technicianSkills,
      certifications: app.certifications ?? [],
      trainingHistory: [],
      employmentStatus: app.employmentStatus as 'employed' | 'self-employed' | 'unemployed',
      employer: app.employer,
      refrigerantsHandled: (app.refrigerantsHandled as string[]) ?? [],
      surveyData: app.surveyData ?? null,
      registrationDate: today.toISOString().split('T')[0],
      expiryDate: expiry.toISOString().split('T')[0],
      status: 'active',
    });
    const [decided] = await tx.update(technicianApplications).set({
      status: 'approved',
      reviewedBy: session.name,
      reviewedAt: new Date(),
      nouDecidedById: session.id,
      nouDecidedBy: session.name,
      nouDecidedAt: new Date(),
      nouDecisionReason: reason,
      approvedTechnicianId: technicianId,
    }).where(and(eq(technicianApplications.id, id), eq(technicianApplications.status, 'pending-nou'))).returning({ id: technicianApplications.id });
    if (!decided) throw new AlreadyDecidedError();
    await tx.insert(memberships).values({
      id: membershipId,
      technicianId,
      applicationId: app.id,
      membershipNumber,
      membershipType: 'standard',
      province: app.province,
      status: 'active',
      startDate: today.toISOString().split('T')[0],
      expiryDate: membershipExpiry,
      approvedBy: session.name,
      approvedAt: today,
    });
  });
  } catch (error) {
    if (error instanceof AlreadyDecidedError) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });
    throw error;
  }

  recordAuditEvent({
    entityType: 'membership',
    entityId: membershipId,
    action: 'membership_created',
    newStatus: 'active',
    performedBy: session.name,
    performedByRole: session.role,
    notes: `Created on approval of application ${app.id}`,
  }).catch(logAndIgnore('approve membership audit'));

  // Email the technician and record the decision — best-effort, never blocks approval
  await afterApplicationApproved(
    { entityType: 'technician_application', entityId: app.id, role: 'technician', name: app.name, email: app.email },
    { name: session.name, role: session.role },
    app.status,
    reason,
  );

  await sendMembershipConfirmationEmail({
    email: app.email,
    name: app.name,
    membershipNumber,
    expiryDate: membershipExpiry,
    log: { entityType: 'membership', entityId: membershipId, label: app.name },
  });

  return NextResponse.json({
    id: app.id,
    status: 'approved',
    approvedTechnicianId: technicianId,
    reviewedAt: today.toISOString(),
    reviewedBy: session.name,
    membershipId,
    membershipNumber,
    membershipExpiryDate: membershipExpiry,
  });
}

/**
 * Approves an application for someone who is already on the registry: their login is created with the
 * password they chose, the application is linked to the existing record, and an active membership is
 * added if they have none. The registry record itself is left as it is, so no duplicate appears.
 */
async function linkToExistingRecord(input: {
  app: typeof technicianApplications.$inferSelect;
  existing: { id: string; registrationNumber: string; name: string };
  reviewer: { id: string; name: string; role: string };
  reason: string;
}): Promise<Response> {
  const { app, existing, reviewer, reason } = input;
  try {
    await provisionUserFromApplication({ name: app.name, email: app.email, passwordHash: app.passwordHash, role: 'technician', region: app.region });
  } catch (error) {
    if (error instanceof ProvisionConflictError) return NextResponse.json({ error: error.message }, { status: 409 });
    throw error;
  }

  const today = new Date();
  const [activeMembership] = await db.select({ id: memberships.id }).from(memberships)
    .where(and(eq(memberships.technicianId, existing.id), eq(memberships.status, 'active'))).limit(1);
  let membershipNumber: string | undefined;
  const membershipExpiry = `${today.getFullYear()}-12-31`;
  if (!activeMembership) membershipNumber = await generateMembershipNumber();

  await db.transaction(async (tx) => {
    const [decided] = await tx.update(technicianApplications).set({
      status: 'approved',
      reviewedBy: reviewer.name,
      reviewedAt: today,
      nouDecidedById: reviewer.id,
      nouDecidedBy: reviewer.name,
      nouDecidedAt: today,
      nouDecisionReason: reason,
      approvedTechnicianId: existing.id,
    }).where(and(eq(technicianApplications.id, app.id), eq(technicianApplications.status, 'pending-nou'))).returning({ id: technicianApplications.id });
    if (!decided) throw new AlreadyDecidedError();
    if (membershipNumber) {
      await tx.insert(memberships).values({
        technicianId: existing.id,
        applicationId: app.id,
        membershipNumber,
        membershipType: 'standard',
        province: app.province,
        status: 'active',
        startDate: today.toISOString().split('T')[0],
        expiryDate: membershipExpiry,
        approvedBy: reviewer.name,
        approvedAt: today,
      });
    }
  });

  await recordAuditEvent({
    entityType: 'technician_application',
    entityId: app.id,
    action: 'linked_to_registry_record',
    previousStatus: app.status,
    newStatus: 'approved',
    performedBy: reviewer.name,
    performedByRole: reviewer.role,
    notes: `Linked to existing registry record ${existing.registrationNumber}. Reason: ${reason}`,
  }).catch(logAndIgnore('approve registry-link audit'));

  await afterApplicationApproved(
    { entityType: 'technician_application', entityId: app.id, role: 'technician', name: app.name, email: app.email },
    { name: reviewer.name, role: reviewer.role },
    app.status,
    reason,
  );
  if (membershipNumber) {
    await sendMembershipConfirmationEmail({
      email: app.email, name: app.name, membershipNumber, expiryDate: membershipExpiry,
      log: { entityType: 'technician_application', entityId: app.id, label: app.name },
    });
  }

  return NextResponse.json({
    id: app.id,
    status: 'approved',
    approvedTechnicianId: existing.id,
    linkedExisting: true,
    registrationNumber: existing.registrationNumber,
    reviewedAt: today.toISOString(),
    reviewedBy: reviewer.name,
  });
}
