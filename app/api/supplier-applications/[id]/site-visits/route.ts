import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { applicationDocuments, supplierApplications, supplierSiteVisits, type SiteVisitFileRef } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';
import { safeDocumentName } from '@/lib/application-documents';
import { validateUpload } from '@/lib/upload-limits';
import { matchesDeclaredType, SIGNATURE_BYTES_NEEDED } from '@/lib/server/file-signatures';
import { listSiteVisits } from '@/lib/server/site-visits';
import { PRE_NOU_STATUSES, PENDING_NOU } from '@/lib/server/application-rules';
import { MAX_SITE_VISIT_FILES, toSiteVisitView, validateSiteVisitFields } from '@/lib/site-visits';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** HEVACRAZ and the National Ozone Unit read a supplier's site visits, latest first. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole(req, ['org_admin', 'nou_officer']);
  } catch (e) {
    return e as Response;
  }
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json((await listSiteVisits(id)).map(toSiteVisitView));
}

/** HEVACRAZ records a site visit: date, officer, outcome, notes, and optional photos and report files. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const [application] = await db.select({ id: supplierApplications.id, status: supplierApplications.status })
    .from(supplierApplications).where(eq(supplierApplications.id, id)).limit(1);
  if (!application) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!PRE_NOU_STATUSES.includes(application.status) && application.status !== PENDING_NOU) {
    return NextResponse.json({ error: `A ${application.status} application cannot have a new site visit.` }, { status: 409 });
  }

  const declared = Number(req.headers.get('content-length') ?? 0);
  if (declared > (MAX_SITE_VISIT_FILES * 5 + 1) * 1024 * 1024) {
    return NextResponse.json({ error: 'The upload is too large. Each file must be 5 MB or less — compress large scans and try again.' }, { status: 413 });
  }
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Send the visit as a form.' }, { status: 400 });

  const text = (key: string) => (typeof form.get(key) === 'string' ? (form.get(key) as string).trim() : '');
  const fields = validateSiteVisitFields({ visitDate: text('visitDate'), officerName: text('officerName'), outcome: text('outcome'), notes: text('notes') }, new Date());
  if (!fields.ok) return NextResponse.json({ error: fields.error }, { status: 400 });

  const uploads = form.getAll('files').filter((f): f is File => f instanceof File && (f.size > 0 || !!f.name));
  if (uploads.length > MAX_SITE_VISIT_FILES) {
    return NextResponse.json({ error: `Attach at most ${MAX_SITE_VISIT_FILES} files to one visit.` }, { status: 400 });
  }
  const prepared: Array<{ name: string; type: string; data: Buffer }> = [];
  for (const file of uploads) {
    const check = validateUpload({ name: file.name, type: file.type, size: file.size });
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    const data = Buffer.from(await file.arrayBuffer());
    if (!matchesDeclaredType(data.subarray(0, SIGNATURE_BYTES_NEEDED), file.type)) {
      return NextResponse.json({ error: `${file.name} does not look like a real PDF, JPG or PNG. Upload the original file.` }, { status: 400 });
    }
    prepared.push({ name: file.name, type: file.type, data });
  }

  const [visit] = await db.insert(supplierSiteVisits).values({
    supplierApplicationId: id,
    visitDate: fields.value.visitDate,
    officerName: fields.value.officerName,
    recordedById: session.id,
    recordedBy: session.name,
    outcome: fields.value.outcome,
    notes: fields.value.notes,
  }).returning();

  let files: SiteVisitFileRef[] = [];
  if (prepared.length > 0) {
    try {
      files = await db.insert(applicationDocuments).values(prepared.map((f) => ({
        entityType: 'supplier_site_visit',
        entityId: visit.id,
        fileName: safeDocumentName(f.name),
        fileType: f.type,
        sizeBytes: f.data.length,
        data: f.data,
        docType: 'site_visit_file',
      }))).returning({ id: applicationDocuments.id, fileName: applicationDocuments.fileName, fileType: applicationDocuments.fileType, sizeBytes: applicationDocuments.sizeBytes });
      await db.update(supplierSiteVisits).set({ files }).where(eq(supplierSiteVisits.id, visit.id));
    } catch (err) {
      await db.delete(supplierSiteVisits).where(eq(supplierSiteVisits.id, visit.id)).catch(() => undefined);
      throw err;
    }
  }
  return NextResponse.json(toSiteVisitView({ ...visit, files }), { status: 201 });
}
