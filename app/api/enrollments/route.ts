import { NextResponse } from 'next/server';
import { capRows, MAX_LIST_ROWS } from '@/lib/server/list-limits';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { courseEnrollments } from '@/db/schema/index';
import { requireRole } from '@/lib/server/auth';

/** The signed-in learner's own enrollments. */
export async function GET(req: Request) {
  let session;
  try {
    session = await requireRole(req, ['student', 'technician', 'contractor']);
  } catch (e) {
    return e as Response;
  }

  const { rows, headers } = capRows(await db
    .select({ courseId: courseEnrollments.courseId, enrolledAt: courseEnrollments.enrolledAt })
    .from(courseEnrollments)
    .where(eq(courseEnrollments.userId, session.id))
    .limit(MAX_LIST_ROWS + 1));
  return NextResponse.json(rows.map((row) => ({ courseId: row.courseId, enrolledAt: row.enrolledAt.toISOString() })), { headers });
}
