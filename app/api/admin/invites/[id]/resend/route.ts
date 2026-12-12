import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { invites } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { recordAuditEventSafe } from '@/lib/server/audit';
import { sendInviteEmail } from '@/lib/server/email';
import { SITE_URL } from '@/lib/site-url';

const INVITE_TTL_DAYS = 7;

/** Emails the same invite link again and gives it a fresh week. Supplier invites have their own route. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  const { id } = await params;
  const [existing] = await db.select().from(invites).where(eq(invites.id, id)).limit(1);
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (existing.status !== 'pending' || existing.expiresAt < new Date()) {
    return NextResponse.json({ error: 'Only pending invites can be resent' }, { status: 400 });
  }
  if (existing.role === 'vendor') {
    return NextResponse.json({ error: 'Resend supplier invites with the supplier invite resend action' }, { status: 400 });
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITE_TTL_DAYS);
  const [invite] = await db.update(invites).set({ expiresAt }).where(eq(invites.id, id)).returning();

  const inviteUrl = `${SITE_URL}/accept-invite?token=${invite.token}`;
  const result = await sendInviteEmail({
    email: invite.email, inviteUrl, role: invite.role, invitedBy: session.name,
    log: { entityType: 'invite', entityId: invite.id, label: invite.role.replace('_', ' ') },
  });

  await recordAuditEventSafe({
    entityType: 'invite',
    entityId: invite.id,
    action: 'invite_resent',
    performedBy: session.name,
    performedByRole: session.role,
    notes: `Invite for ${invite.email}`,
  });

  return NextResponse.json({ invite, inviteUrl, emailSent: result.sent });
}
