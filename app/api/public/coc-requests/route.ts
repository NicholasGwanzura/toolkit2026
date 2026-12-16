import { failedLookupBlocked, publicLookupLimit, recordFailedLookup } from '@/lib/server/rate-limit';
import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { cocRequests, technicians } from '@/db/schema/index';
import { normaliseRegistrationNumber } from '@/lib/registration-number';

// Public CoC verification lookup — only ever returns approved certificates, and only the
// fields relevant to confirming legitimacy (no internal review notes).
export async function GET(req: Request) {
  const limited = await publicLookupLimit(req, 'coc');
  if (limited) return limited;
  const blocked = await failedLookupBlocked(req, 'coc');
  if (blocked) return blocked;
  const url = new URL(req.url);
  const q = url.searchParams.get('q');
  const token = url.searchParams.get('token');

  if (!q || !token || q.length > 100 || token.length > 200) {
    return NextResponse.json({ error: 'Certificate number and verification token are required' }, { status: 400 });
  }

  const conditions = [eq(cocRequests.status, 'approved')];
  conditions.push(eq(cocRequests.certificateNumber, normaliseRegistrationNumber(q)));
  conditions.push(eq(cocRequests.verificationToken, token));

  const [row] = await db.select().from(cocRequests).where(and(...conditions)).limit(1);

  if (!row) {
    await recordFailedLookup(req, 'coc');
    return NextResponse.json({ error: 'No approved certificate matches that reference.' }, { status: 404 });
  }

  // The standing of the technician who issued it, so a suspended or lapsed technician is never shown as plain green.
  const [holder] = await db
    .select({ status: technicians.status, expiryDate: technicians.expiryDate })
    .from(technicians)
    .where(eq(technicians.id, row.technicianId))
    .limit(1);

  return NextResponse.json({
    holder: holder ?? null,
    certificateNumber: row.certificateNumber,
    technicianName: row.technicianName,
    equipmentType: row.equipmentType,
    // The site is shown so a certificate can be matched to an installation. The client's name is not.
    location: row.location,
    sector: row.sector,
    refrigerantCode: row.refrigerantCode,
    chargeKg: row.chargeKg === null ? null : Number(row.chargeKg),
    installationDate: row.installationDate,
    status: row.status,
    issuedDate: row.issuedDate,
  });
}
