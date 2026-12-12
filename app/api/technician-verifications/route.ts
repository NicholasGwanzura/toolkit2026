import { NextResponse } from 'next/server';
import { escapeLike } from '@/lib/server/sql-like';
import { eq, ilike } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicianVerifications, technicians } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { requireApprovedSupplier } from '@/lib/server/supplier-access';
import { toPublicTechnician } from '@/lib/server/public-technician';
import { verificationOutcome } from '@/lib/buyer-verification';
import type { TechnicianVerification, VerificationMethod, VerificationResult } from '@/lib/platformStore';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toVerification(row: typeof technicianVerifications.$inferSelect): TechnicianVerification {
  return {
    id: row.id,
    vendorId: row.vendorId,
    vendorName: row.vendorName,
    method: row.method as VerificationMethod,
    query: row.query,
    technicianId: row.technicianId ?? undefined,
    result: row.result as VerificationResult,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function GET(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['vendor', 'org_admin', 'nou_officer']);
  } catch (e) {
    return e as Response;
  }

  if (session.role === 'vendor') {
    const rows = await db
      .select()
      .from(technicianVerifications)
      .where(eq(technicianVerifications.vendorId, session.id));
    return NextResponse.json(rows.map(toVerification));
  }

  const rows = await db.select().from(technicianVerifications);
  return NextResponse.json(rows.map(toVerification));
}

export async function POST(req: Request) {
  let session;
  try {
    session = await requireApprovedSupplier(req);
  } catch (e) {
    return e as Response;
  }

  const body = await req.json().catch(() => null) as { method?: VerificationMethod; query?: unknown; technicianId?: unknown } | null;
  const method = body?.method;
  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  const technicianId = typeof body?.technicianId === 'string' ? body.technicianId : '';
  if (!method || !['reg_number', 'qr', 'name'].includes(method) || !query) {
    return NextResponse.json({ error: 'method and query are required' }, { status: 400 });
  }
  // A name can match several people, so a name check must say which record was picked.
  if (method === 'name' && !UUID.test(technicianId)) {
    return NextResponse.json({ error: 'Search by name, then select the technician from the results.' }, { status: 400 });
  }

  const match = method === 'reg_number'
    // Case-insensitive exact match: no wildcards, and any in the input are escaped.
    ? ilike(technicians.registrationNumber, escapeLike(query))
    : method === 'qr'
      ? eq(technicians.qrToken, query)
      : eq(technicians.id, technicianId);
  const [techRow] = await db.select().from(technicians).where(match).limit(1);

  const result = verificationOutcome(techRow);

  const [inserted] = await db
    .insert(technicianVerifications)
    .values({
      vendorId: session.id,
      vendorName: session.name,
      method,
      query,
      technicianId: techRow?.id ?? null,
      result,
      createdAt: new Date(),
    })
    .returning();

  return NextResponse.json({
    // Public-registry view only: a lookup by partial name must not hand out ID numbers or contact details.
    technician: techRow ? toPublicTechnician(techRow) : null,
    result,
    verification: toVerification(inserted),
  }, { status: 201 });
}
