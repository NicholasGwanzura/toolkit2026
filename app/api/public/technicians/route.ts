import { failedLookupBlocked, publicLookupLimit, recordFailedLookup } from '@/lib/server/rate-limit';
import { NextResponse } from 'next/server';
import { sql, asc, or, ilike } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicians } from '@/db/schema/index';
import { toPublicLookupTechnician } from '@/lib/server/public-technician';
import { escapeLike } from '@/lib/server/sql-like';
import { normaliseName, normaliseRegistrationNumber } from '@/lib/registration-number';

/** Name search shows at most this many people, and needs this many characters, so it cannot list the registry. */
const MAX_NAME_RESULTS = 5;
const MIN_NAME_LENGTH = 3;

// Public technician lookup. `mode=registration` (default) is an exact, case-insensitive match on the
// normalised number; `mode=name` matches the start of the name or of any word in it. Only the minimal
// public fields come back (see toPublicLookupTechnician).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get('mode') === 'name' ? 'name' : 'registration';
  const raw = url.searchParams.get('q') ?? '';

  // Name searches are the easiest way to harvest the registry, so they get their own tighter limit.
  const limited = await publicLookupLimit(req, mode === 'name' ? 'technicians-name' : 'technicians', mode === 'name' ? 15 : 60);
  if (limited) return limited;
  const blocked = await failedLookupBlocked(req, 'technicians');
  if (blocked) return blocked;

  if (raw.length > 100) return NextResponse.json({ error: 'That search is too long.' }, { status: 400 });

  if (mode === 'name') {
    const name = normaliseName(raw);
    if (name.length < MIN_NAME_LENGTH) {
      return NextResponse.json({ error: `Enter at least ${MIN_NAME_LENGTH} characters of the name.` }, { status: 400 });
    }
    const pattern = escapeLike(name);
    const rows = await db
      .select()
      .from(technicians)
      .where(or(ilike(technicians.name, `${pattern}%`), ilike(technicians.name, `% ${pattern}%`)))
      .orderBy(asc(technicians.name), asc(technicians.registrationNumber))
      .limit(MAX_NAME_RESULTS);
    if (rows.length === 0) await recordFailedLookup(req, 'technicians');
    return NextResponse.json(rows.map(toPublicLookupTechnician));
  }

  const registrationNumber = normaliseRegistrationNumber(raw);
  if (registrationNumber.length < 2) {
    return NextResponse.json({ error: 'Enter the full registration number.' }, { status: 400 });
  }
  const rows = await db
    .select()
    .from(technicians)
    .where(sql`upper(${technicians.registrationNumber}) = ${registrationNumber}`)
    .limit(1);
  if (rows.length === 0) await recordFailedLookup(req, 'technicians');
  return NextResponse.json(rows.map(toPublicLookupTechnician));
}
