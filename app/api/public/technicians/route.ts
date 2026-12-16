import { failedLookupBlocked, publicLookupLimit, recordFailedLookup } from '@/lib/server/rate-limit';
import { NextResponse } from 'next/server';
import { sql, asc, or, ilike, and, exists, eq, inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicians, installations } from '@/db/schema/index';
import { certifiedCondition, findProvince, publicPhotoUrl, toPublicLookupTechnician } from '@/lib/server/public-technician';
import { escapeLike } from '@/lib/server/sql-like';
import { findPublicService, findRacSubSector } from '@/lib/rac-subsectors';
import { normaliseName, normaliseRegistrationNumber } from '@/lib/registration-number';

/** Name search shows at most this many people, and needs this many characters, so it cannot list the registry. */
const MAX_NAME_RESULTS = 5;
const MIN_NAME_LENGTH = 3;
const SECTORS = ['domestic', 'commercial', 'industrial'] as const;
type Sector = (typeof SECTORS)[number];

/** Distinct recorded sectors per technician, in one query. Sector names only, never installation details. */
async function sectorsFor(ids: string[]): Promise<Map<string, string[]>> {
  const bySector = new Map<string, string[]>();
  if (ids.length === 0) return bySector;
  const found = await db
    .selectDistinct({ technicianId: installations.technicianId, sector: installations.sector })
    .from(installations)
    .where(inArray(installations.technicianId, ids));
  for (const { technicianId, sector } of found) {
    if (!sector) continue;
    bySector.set(technicianId, [...(bySector.get(technicianId) ?? []), sector]);
  }
  for (const [id, list] of bySector) bySector.set(id, SECTORS.filter((s) => list.includes(s)));
  return bySector;
}

const DIRECTORY_PAGE_SIZE = 12;
const MAX_DISTRICT_LENGTH = 80;
const MAX_PAGE = 10_000;

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

// Directory: filtered, paged list of active, in-date technicians. Never contact details.
async function directory(req: Request, url: URL) {
  const limited = await publicLookupLimit(req, 'technicians-directory', 60);
  if (limited) return limited;

  const rawSector = url.searchParams.get('sector');
  if (rawSector && !SECTORS.includes(rawSector as Sector)) return bad('Choose Domestic, Commercial or Industrial.');
  const sector = (rawSector || null) as Sector | null;

  const rawSubSector = url.searchParams.get('subSector');
  const subSector = rawSubSector ? findRacSubSector(rawSubSector) : undefined;
  if (rawSubSector && !subSector) return bad('Choose a sub-sector from the list.');

  const rawService = url.searchParams.get('service');
  const service = rawService ? findPublicService(rawService) : undefined;
  if (rawService && !service) return bad('Choose Installation and Assembly or Servicing and Maintenance.');

  const rawProvince = url.searchParams.get('province');
  const province = rawProvince ? findProvince(rawProvince) : undefined;
  if (rawProvince && !province) return bad('Choose a province from the list.');

  const district = (url.searchParams.get('district') ?? '').trim();
  if (district.length > MAX_DISTRICT_LENGTH) return bad('That district is too long.');

  const rawPage = url.searchParams.get('page');
  const page = rawPage === null || rawPage === '' ? 1 : Number(rawPage);
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) return bad('Page must be a whole number from 1.');

  const where = and(
    certifiedCondition(),
    sector
      ? exists(
          db
            .select({ one: sql`1` })
            .from(installations)
            .where(and(eq(installations.technicianId, technicians.id), eq(installations.sector, sector))),
        )
      : undefined,
    subSector ? or(...subSector.terms.map((term) => ilike(technicians.specialization, `%${escapeLike(term)}%`))) : undefined,
    service ? inArray(technicians.technicianSkills, [...service.skills]) : undefined,
    province ? sql`lower(${technicians.province}) = ${province.toLowerCase()}` : undefined,
    district ? sql`lower(${technicians.district}) = ${district.toLowerCase()}` : undefined,
  );

  const [counted] = await db.select({ total: sql<number>`count(*)::int` }).from(technicians).where(where);
  const rows = await db
    .select()
    .from(technicians)
    .where(where)
    .orderBy(asc(technicians.name), asc(technicians.registrationNumber))
    .limit(DIRECTORY_PAGE_SIZE)
    .offset((page - 1) * DIRECTORY_PAGE_SIZE);
  const sectorMap = await sectorsFor(rows.map((r) => r.id));
  const photos = await Promise.all(rows.map((r) => publicPhotoUrl(r.photoKey)));
  return NextResponse.json({
    items: rows.map((r, i) => ({ ...toPublicLookupTechnician(r, sectorMap.get(r.id)), district: r.district, photoUrl: photos[i] })),
    total: Number(counted?.total ?? 0),
    page,
    pageSize: DIRECTORY_PAGE_SIZE,
  });
}

// Public technician lookup. `mode=registration` (default) is an exact, case-insensitive match on the
// normalised number; `mode=name` matches the start of the name or of any word in it. Only the minimal
// public fields come back (see toPublicLookupTechnician).
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get('mode') === 'directory') return directory(req, url);
  const mode = url.searchParams.get('mode') === 'name' ? 'name' : 'registration';
  const raw = url.searchParams.get('q') ?? '';

  // Name searches are the easiest way to harvest the registry, so they get their own tighter limit.
  const limited = await publicLookupLimit(req, mode === 'name' ? 'technicians-name' : 'technicians', mode === 'name' ? 15 : 60);
  if (limited) return limited;
  const blocked = await failedLookupBlocked(req, 'technicians');
  if (blocked) return blocked;

  if (raw.length > 100) return NextResponse.json({ error: 'That search is too long.' }, { status: 400 });

  const rawSector = url.searchParams.get('sector');
  let sector: Sector | null = null;
  if (rawSector) {
    if (!SECTORS.includes(rawSector as Sector)) {
      return NextResponse.json({ error: 'Choose Domestic, Commercial or Industrial.' }, { status: 400 });
    }
    sector = rawSector as Sector;
  }

  const rawSubSector = url.searchParams.get('subSector');
  const subSector = rawSubSector ? findRacSubSector(rawSubSector) : undefined;
  if (rawSubSector && !subSector) {
    return NextResponse.json({ error: 'Choose a sub-sector from the list.' }, { status: 400 });
  }
  const rawService = url.searchParams.get('service');
  const service = rawService ? findPublicService(rawService) : undefined;
  if (rawService && !service) {
    return NextResponse.json({ error: 'Choose Installation and Assembly or Servicing and Maintenance.' }, { status: 400 });
  }

  if (mode === 'name') {
    const name = normaliseName(raw);
    if (name.length < MIN_NAME_LENGTH) {
      return NextResponse.json({ error: `Enter at least ${MIN_NAME_LENGTH} characters of the name.` }, { status: 400 });
    }
    const pattern = escapeLike(name);
    const rows = await db
      .select()
      .from(technicians)
      .where(
        and(
          or(ilike(technicians.name, `${pattern}%`), ilike(technicians.name, `% ${pattern}%`)),
          sector
            ? exists(
                db
                  .select({ one: sql`1` })
                  .from(installations)
                  .where(and(eq(installations.technicianId, technicians.id), eq(installations.sector, sector))),
              )
            : undefined,
          subSector ? or(...subSector.terms.map((term) => ilike(technicians.specialization, `%${escapeLike(term)}%`))) : undefined,
          service ? inArray(technicians.technicianSkills, [...service.skills]) : undefined,
        ),
      )
      .orderBy(asc(technicians.name), asc(technicians.registrationNumber))
      .limit(MAX_NAME_RESULTS);
    if (rows.length === 0) await recordFailedLookup(req, 'technicians');
    const sectorMap = await sectorsFor(rows.map((r) => r.id));
    return NextResponse.json(rows.map((r) => toPublicLookupTechnician(r, sectorMap.get(r.id))));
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
  const sectorMap = await sectorsFor(rows.map((r) => r.id));
  return NextResponse.json(rows.map((r) => toPublicLookupTechnician(r, sectorMap.get(r.id))));
}
