import { NextResponse } from 'next/server';
import { and, asc, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicians } from '@/db/schema/index';
import { publicLookupLimit } from '@/lib/server/rate-limit';
import { certifiedCondition, findProvince } from '@/lib/server/public-technician';

// Districts that currently have at least one certified (active, in-date) technician in a province.
// Names only, so the directory can offer a District filter without listing anyone.
export async function GET(req: Request) {
  const limited = await publicLookupLimit(req, 'technicians-areas', 60);
  if (limited) return limited;

  const rawProvince = new URL(req.url).searchParams.get('province') ?? '';
  const province = findProvince(rawProvince);
  if (!province) return NextResponse.json({ error: 'Choose a province from the list.' }, { status: 400 });

  const rows = await db
    .selectDistinct({ district: technicians.district })
    .from(technicians)
    .where(and(certifiedCondition(), sql`lower(${technicians.province}) = ${province.toLowerCase()}`, sql`btrim(${technicians.district}) <> ''`))
    .orderBy(asc(technicians.district));
  return NextResponse.json({ districts: rows.map((r) => r.district.trim()).filter(Boolean) });
}
