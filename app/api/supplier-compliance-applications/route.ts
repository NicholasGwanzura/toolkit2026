import { NextResponse } from 'next/server';
import { MAX_LIST_ROWS } from '@/lib/server/list-limits';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '@/db/client';
import { supplierComplianceApplications } from '@/db/schema/index';
import { readSessionFromRequest } from '@/lib/server/auth';
import { requireApprovedSupplier } from '@/lib/server/supplier-access';
import type { SupplierComplianceApplication } from '@/types/index';

function toSupplierComplianceApplication(row: typeof supplierComplianceApplications.$inferSelect): SupplierComplianceApplication {
  return {
    id: row.id,
    supplierEmail: row.supplierEmail,
    supplierName: row.supplierName,
    certificateType: row.certificateType as SupplierComplianceApplication['certificateType'],
    monthCoverage: row.monthCoverage,
    sitesCovered: Number(row.sitesCovered),
    contactPerson: row.contactPerson,
    supportingSummary: row.supportingSummary,
    status: row.status as SupplierComplianceApplication['status'],
    submittedAt: row.submittedAt.toISOString(),
    notes: row.notes ?? undefined,
  };
}

export async function GET(req: Request) {
  const session = await readSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (session.role === 'vendor') {
    const rows = await db
      .select()
      .from(supplierComplianceApplications)
      .where(eq(supplierComplianceApplications.supplierEmail, session.email));
    return NextResponse.json(rows.map(toSupplierComplianceApplication));
  }

  if (session.role === 'org_admin' || session.role === 'nou_officer') {
    const rows = await db.select().from(supplierComplianceApplications).limit(MAX_LIST_ROWS);
    return NextResponse.json(rows.map(toSupplierComplianceApplication));
  }

  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

export async function POST(req: Request) {
  let session;
  try {
    session = await requireApprovedSupplier(req);
  } catch (e) {
    return e as Response;
  }

  const body = await req.json().catch(() => ({})) as Partial<SupplierComplianceApplication>;

  if (!body.certificateType || !body.monthCoverage) {
    return NextResponse.json({ error: 'certificateType and monthCoverage are required' }, { status: 400 });
  }
  const sites = Number(body.sitesCovered);
  if (!Number.isInteger(sites) || sites < 1) {
    return NextResponse.json({ error: 'sitesCovered must be a whole number, 1 or more' }, { status: 400 });
  }

  // One live request per certificate type and month. A rejected one can be filed again.
  const [existing] = await db
    .select({ id: supplierComplianceApplications.id })
    .from(supplierComplianceApplications)
    .where(and(
      eq(supplierComplianceApplications.supplierEmail, session.email),
      eq(supplierComplianceApplications.certificateType, body.certificateType as typeof supplierComplianceApplications.$inferInsert['certificateType']),
      eq(supplierComplianceApplications.monthCoverage, body.monthCoverage),
      ne(supplierComplianceApplications.status, 'rejected'),
    ))
    .limit(1);
  if (existing) {
    return NextResponse.json({ error: `You already have a request of this type for ${body.monthCoverage}.` }, { status: 409 });
  }

  const [inserted] = await db
    .insert(supplierComplianceApplications)
    .values({
      supplierEmail: session.email,
      supplierName: session.name,
      certificateType: body.certificateType as typeof supplierComplianceApplications.$inferInsert['certificateType'],
      monthCoverage: body.monthCoverage,
      sitesCovered: String(sites),
      contactPerson: body.contactPerson ?? session.name,
      supportingSummary: body.supportingSummary ?? '',
      status: 'submitted',
      notes: body.notes,
      submittedAt: new Date(),
      createdAt: new Date(),
    })
    .returning();

  return NextResponse.json(toSupplierComplianceApplication(inserted), { status: 201 });
}
