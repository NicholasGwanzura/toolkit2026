import { publicLookupLimit } from '@/lib/server/rate-limit';
import { NextResponse } from 'next/server';
import { eq, ilike, or, asc } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicians } from '@/db/schema/index';
import { toPublicTechnician } from '@/lib/server/public-technician';
import { escapeLike } from '@/lib/server/sql-like';

const MAX_RESULTS = 20;

export async function GET(req: Request) {
  const limited = await publicLookupLimit(req, 'technicians');
  if (limited) return limited;
  const url = new URL(req.url);
  const q = url.searchParams.get('q')?.trim();
  if (!q || q.length < 2 || q.length > 100) {
    return NextResponse.json({ error: 'Enter at least two characters to search the registry' }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(technicians)
    .where(or(eq(technicians.registrationNumber, q.toUpperCase()), ilike(technicians.name, `${escapeLike(q)}%`)))
    .orderBy(asc(technicians.registrationNumber))
    .limit(MAX_RESULTS);
  return NextResponse.json(rows.map(toPublicTechnician));
}
