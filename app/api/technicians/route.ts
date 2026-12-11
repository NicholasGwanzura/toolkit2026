import { isTechnicianSkills } from '@/lib/technician-skills';
import { escapeLike } from '@/lib/server/sql-like';
import { NextResponse } from 'next/server';
import { MAX_LIST_ROWS, capRows } from '@/lib/server/list-limits';
import { parsePaging, pagedBody } from '@/lib/paging';
import { parseTechnicianFilters } from '@/lib/technician-query';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { memberships, technicians } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { requireApprovedSupplier } from '@/lib/server/supplier-access';
import { toPublicTechnician } from '@/lib/server/public-technician';
import type { Technician } from '@/types/index';

function toTechnician(row: typeof technicians.$inferSelect, includeSensitive = false): Technician {
  return {
    id: row.id,
    name: row.name,
    nationalId: includeSensitive ? row.nationalId : '',
    registrationNumber: row.registrationNumber,
    region: row.region,
    province: row.province,
    district: row.district,
    contactNumber: includeSensitive ? row.contactNumber : '',
    email: includeSensitive ? row.email ?? undefined : undefined,
    specialization: row.specialization,
    technicianSkills: row.technicianSkills ?? undefined,
    certifications: row.certifications as Technician['certifications'],
    trainingHistory: row.trainingHistory as Technician['trainingHistory'],
    employmentStatus: row.employmentStatus as Technician['employmentStatus'],
    employer: row.employer ?? undefined,
    refrigerantsHandled: row.refrigerantsHandled as string[],
    supplierId: row.supplierId ?? undefined,
    registrationDate: row.registrationDate,
    expiryDate: row.expiryDate,
    status: row.status as Technician['status'],
    lastRenewalDate: row.lastRenewalDate ?? undefined,
    nextRenewalDate: row.nextRenewalDate ?? undefined,
    surveyData: includeSensitive ? (row.surveyData as Technician['surveyData']) ?? undefined : undefined,
  };
}

export async function GET(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['technician', 'contractor', 'trainer', 'lecturer', 'org_admin', 'nou_officer', 'vendor']);
    // Suppliers need the registry to log a sale or find a buyer, which only approved suppliers may do.
    if (session.role === 'vendor') session = await requireApprovedSupplier(req);
  } catch (e) {
    return e as Response;
  }

  const params = new URL(req.url).searchParams;
  const isAdmin = session.role === 'org_admin';
  // Suppliers get the public-registry view only.
  const serialize = session.role === 'vendor'
    ? toPublicTechnician
    : (row: typeof technicians.$inferSelect) => toTechnician(row, isAdmin);
  const q = params.get('q');
  const filters = parseTechnicianFilters(params);
  const paging = parsePaging(params);

  const conditions: SQL[] = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    conditions.push(or(ilike(technicians.name, like), ilike(technicians.registrationNumber, like))!);
  }
  if (filters.search) {
    const like = `%${escapeLike(filters.search)}%`;
    conditions.push(or(
      ilike(technicians.name, like),
      ilike(technicians.registrationNumber, like),
      ilike(technicians.specialization, like),
      ilike(technicians.province, like),
      ilike(technicians.district, like),
      ilike(technicians.employer, like),
      // Contact details are blanked for non-admins, so they must not be searchable either.
      ...(isAdmin ? [ilike(technicians.nationalId, like), ilike(technicians.contactNumber, like), ilike(technicians.email, like)] : []),
      sql`exists (select 1 from ${memberships} where ${memberships.technicianId} = ${technicians.id} and ${memberships.membershipNumber} ilike ${like})`,
    )!);
  }
  if (filters.province) conditions.push(eq(technicians.province, filters.province));
  if (filters.district) conditions.push(eq(technicians.district, filters.district));
  if (filters.specialization) conditions.push(eq(technicians.specialization, filters.specialization));
  if (filters.skills) conditions.push(eq(technicians.technicianSkills, filters.skills));
  if (filters.status) conditions.push(eq(technicians.status, filters.status));
  if (filters.employment) conditions.push(eq(technicians.employmentStatus, filters.employment));
  if (filters.certification) {
    conditions.push(sql`${technicians.certifications} @> ${JSON.stringify([{ status: filters.certification }])}::jsonb`);
  }
  if (filters.membershipStatus === 'none') {
    conditions.push(sql`not exists (select 1 from ${memberships} where ${memberships.technicianId} = ${technicians.id})`);
  } else if (filters.membershipStatus) {
    conditions.push(sql`exists (select 1 from ${memberships} where ${memberships.technicianId} = ${technicians.id} and ${memberships.status} = ${filters.membershipStatus})`);
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // No page asked for (other callers, and exports): everything that matches, up to the safety cap.
  if (!paging) {
    const fetched = await db.select().from(technicians).where(where).orderBy(asc(technicians.name), asc(technicians.id)).limit(MAX_LIST_ROWS + 1);
    const { rows, headers } = capRows(fetched);
    return NextResponse.json(rows.map(serialize), { headers });
  }

  const knownProvinces = ZIMBABWE_PROVINCES.map((province) => province.name);
  const [rows, [totals], provinceRows] = await Promise.all([
    db.select().from(technicians).where(where).orderBy(asc(technicians.name), asc(technicians.id)).limit(paging.pageSize).offset(paging.offset),
    db
      .select({
        total: count(),
        active: sql<number>`count(*) filter (where ${technicians.status} = 'active')`.mapWith(Number),
        employed: sql<number>`count(*) filter (where ${technicians.employmentStatus} = 'employed')`.mapWith(Number),
        provinces: sql<number>`count(distinct ${technicians.province}) filter (where ${technicians.province} in (${sql.join(knownProvinces.map((name) => sql`${name}`), sql`, `)}))`.mapWith(Number),
        towns: sql<number>`count(distinct ${technicians.district})`.mapWith(Number),
        validCertificates: sql<number>`count(*) filter (where ${technicians.certifications} @> '[{"status":"valid"}]'::jsonb)`.mapWith(Number),
      })
      .from(technicians)
      .where(where),
    db.select({ province: technicians.province, total: count() }).from(technicians).groupBy(technicians.province).orderBy(desc(count())),
  ]);

  const { total, ...summary } = totals;
  return NextResponse.json({
    ...pagedBody(rows.map(serialize), Number(total), paging),
    // Counted over everything that matches the filters, not just this page.
    summary: { total: Number(total), ...summary },
    // Registry-wide, ignoring filters: feeds the province quick-filter chips.
    provinceCounts: provinceRows.map((r) => ({ province: r.province, total: Number(r.total) })),
  });
}

export async function POST(req: Request) {
  try {
    await requireRole(req, ['trainer', 'lecturer', 'org_admin']);
  } catch (e) {
    return e as Response;
  }

  const body = (await req.json().catch(() => ({}))) as Partial<Technician>;

  const required: Array<keyof Technician> = [
    'name', 'nationalId', 'registrationNumber', 'region', 'province',
    'district', 'contactNumber', 'specialization',
  ];
  for (const key of required) {
    if (!body[key]) {
      return NextResponse.json({ error: `${key === 'specialization' ? 'RAC sub-sector' : key} is required` }, { status: 400 });
    }
  }

  const today = new Date();
  const expiry = new Date(today);
  expiry.setFullYear(today.getFullYear() + 2);

  const [inserted] = await db
    .insert(technicians)
    .values({
      name: String(body.name).trim(),
      nationalId: String(body.nationalId).trim(),
      registrationNumber: String(body.registrationNumber).trim(),
      region: String(body.region).trim(),
      province: String(body.province).trim(),
      district: String(body.district).trim(),
      contactNumber: String(body.contactNumber).trim(),
      email: body.email ?? null,
      specialization: String(body.specialization).trim(),
      // Optional when an administrator adds an older paper record.
      technicianSkills: isTechnicianSkills(body.technicianSkills) ? body.technicianSkills : null,
      certifications: body.certifications ?? [],
      trainingHistory: body.trainingHistory ?? [],
      employmentStatus: (body.employmentStatus ?? 'employed') as 'employed' | 'self-employed' | 'unemployed',
      employer: body.employer ?? null,
      refrigerantsHandled: body.refrigerantsHandled ?? [],
      registrationDate: body.registrationDate ?? today.toISOString().split('T')[0],
      expiryDate: body.expiryDate ?? expiry.toISOString().split('T')[0],
      status: (body.status ?? 'pending') as 'active' | 'inactive' | 'suspended' | 'pending',
      surveyData: body.surveyData ?? null,
    })
    .returning();

  return NextResponse.json(toTechnician(inserted), { status: 201 });
}
