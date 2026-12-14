import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { recordAuditEventSafe } from '@/lib/server/audit';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { describeApplication, resendApplicantVerification } from '@/lib/server/application-flow';
import { type ApplicationEntityType } from '@/lib/server/email-verification';

const ENTITY_TYPES: readonly string[] = ['technician_application', 'student_application', 'supplier_application', 'registration_application'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * An admin sends an applicant a fresh confirmation link. Only works while the application is open
 * and its email is still unconfirmed; the old link stops working. Rate limited per application so
 * an applicant's inbox cannot be flooded.
 */
export async function POST(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const body = (await req.json().catch(() => ({}))) as { entityType?: unknown; entityId?: unknown };
  const entityType = typeof body.entityType === 'string' ? body.entityType : '';
  const entityId = typeof body.entityId === 'string' ? body.entityId : '';
  if (!ENTITY_TYPES.includes(entityType) || !UUID_RE.test(entityId)) {
    return NextResponse.json({ error: 'Choose an application to resend the confirmation email for.' }, { status: 400 });
  }

  if (!await checkRateLimit(`admin-resend-confirmation:${entityId}`, 3, 60 * 60 * 1000)) {
    return NextResponse.json({ error: 'A confirmation email was already sent a few times in the last hour. Try again later.' }, { status: 429 });
  }

  const application = await describeApplication(entityType as ApplicationEntityType, entityId);
  if (!application) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });

  const sent = await resendApplicantVerification(entityType as ApplicationEntityType, entityId);
  if (!sent) {
    return NextResponse.json({ error: 'This application is not waiting for email confirmation.' }, { status: 409 });
  }

  await recordAuditEventSafe({
    entityType: entityType as ApplicationEntityType,
    entityId,
    action: 'confirmation_resent',
    performedBy: session.name,
    performedByRole: session.role,
    notes: `Confirmation email sent again to ${application.email}`,
  });

  return NextResponse.json({ ok: true, email: application.email });
}
