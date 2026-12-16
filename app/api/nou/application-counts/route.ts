import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/server/auth';
import { loadNouQueueCounts } from '@/lib/server/nou-queue';

/** How many applications are waiting for the National Ozone Unit's final decision. */
export async function GET(req: Request) {
  try {
    await requireRole(req, ['nou_officer', 'org_admin']);
  } catch (e) {
    return e as Response;
  }
  return NextResponse.json(await loadNouQueueCounts());
}
