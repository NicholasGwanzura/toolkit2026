import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { registrationApplications } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { applicantKindFor, checkTwoStepAction, isTwoStepKind } from '@/lib/server/two-step-review';
import { afterApplicationRejected, reviewBlockedReason } from '@/lib/server/application-flow';
import { toRegistrationApplication } from '@/lib/server/registration-serializers';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin', 'nou_officer']);
  } catch (e) {
    return e as Response;
  }

  // `applicantMessage` is the only text the applicant ever sees. `internalNote` stays with admins.
  const body = (await req.json().catch(() => ({}))) as { applicantMessage?: string; reason?: string; internalNotes?: string };
  const applicantMessage = (body.reason ?? body.applicantMessage)?.trim().slice(0, 2000) || undefined;
  const internalNote = body.internalNotes?.trim().slice(0, 1000) || undefined;

  const { id } = await params;
  const [row] = await db.select().from(registrationApplications).where(eq(registrationApplications.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Contractors: a reason is required, HEVACRAZ rejects before the NOU step and the NOU after it.
  // Trainers and lecturers stay one step with HEVACRAZ.
  const kind = applicantKindFor('registration_application', row.role);
  const twoStep = isTwoStepKind(kind);
  if (twoStep) {
    const decision = checkTwoStepAction(session.role === 'nou_officer' ? 'nouReject' : 'hevacrazReject', {
      kind, role: session.role, status: row.status, actorId: session.id, recommenderId: row.hevacrazRecommendedById, reason: applicantMessage,
    });
    if (!decision.ok) return NextResponse.json({ error: decision.message }, { status: decision.httpStatus });
  } else if (session.role !== 'org_admin') {
    return NextResponse.json({ error: 'Only HEVACRAZ administrators can reject this application.' }, { status: 403 });
  }

  const blocked = await reviewBlockedReason('registration_application', id, row.status, 'reject');
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });

  const [updated] = await db
    .update(registrationApplications)
    .set({
      status: 'rejected',
      reviewedBy: session.name,
      reviewedAt: new Date(),
      reviewNote: [applicantMessage, internalNote].filter(Boolean).join(' | ') || null,
      ...(twoStep && session.role === 'nou_officer'
        ? { nouDecidedById: session.id, nouDecidedBy: session.name, nouDecidedAt: new Date(), nouDecisionReason: applicantMessage }
        : {}),
    })
    .where(and(eq(registrationApplications.id, id), eq(registrationApplications.status, row.status)))
    .returning();
  if (!updated) return NextResponse.json({ error: 'This application has already moved on. Refresh the list.' }, { status: 409 });

  await afterApplicationRejected(
    { entityType: 'registration_application', entityId: id, role: row.role, name: `${row.firstName} ${row.lastName}`.trim(), email: row.email },
    { name: session.name, role: session.role },
    row.status,
    { applicantMessage, internalNote: twoStep ? [applicantMessage, internalNote].filter(Boolean).join(' | ') : internalNote },
  );

  return NextResponse.json(toRegistrationApplication(updated));
}
