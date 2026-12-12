import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicians } from '@/db/schema/index';
import { readSessionFromRequest, type SessionPayload } from '@/lib/server/auth';

/** Who may issue or reissue a certificate or ID card (the same people who could send one before). */
export const ISSUER_ROLES = ['trainer', 'lecturer', 'org_admin'];
const VIEWER_STAFF_ROLES = [...ISSUER_ROLES, 'nou_officer'];

export type TechnicianRow = typeof technicians.$inferSelect;

/** Staff, or the technician looking at their own record. Returns a Response to send when not allowed. */
export async function authoriseViewer(req: Request, technicianId: string): Promise<{ session: SessionPayload; technician: TechnicianRow } | Response> {
  const session = await readSessionFromRequest(req);
  if (!session) return new Response('Unauthorized', { status: 401 });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(technicianId)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const [technician] = await db.select().from(technicians).where(eq(technicians.id, technicianId)).limit(1);
  if (!technician) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const isStaff = VIEWER_STAFF_ROLES.includes(session.role);
  const isOwn =
    session.role === 'technician' &&
    !!technician.email &&
    technician.email.trim().toLowerCase() === session.email.trim().toLowerCase();
  if (!isStaff && !isOwn) return new Response('Forbidden', { status: 403 });
  return { session, technician };
}
