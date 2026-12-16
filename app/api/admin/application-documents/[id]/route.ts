import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { mayViewApplicationDocument } from '@/lib/student-id';
import { getApplicationDocumentFile } from '@/lib/server/application-documents';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Administrators: download one proof document. Always sent as a download, never rendered inline. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await requireRole(req, ['org_admin', 'nou_officer']);
  } catch (e) {
    return e as Response;
  }
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const file = await getApplicationDocumentFile(id);
  if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (!mayViewApplicationDocument(session.role, file.entityType)) {
    return NextResponse.json({ error: 'Student documents are reviewed by HEVACRAZ only.' }, { status: 403 });
  }

  const asciiName = file.fileName.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '');
  return new Response(new Uint8Array(file.data), {
    headers: {
      'Content-Type': file.fileType,
      'Content-Length': String(file.data.length),
      'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
