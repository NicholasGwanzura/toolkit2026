import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { requireRole } from '@/lib/server/auth';
import { loadGwpLookup } from '@/lib/server/gwp-catalogue';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { aggregateByWorkKind } from '@/lib/work-kind-analytics';

/** Gas used and recovered, split into installation and servicing, nationally and per province. All time. */
export async function GET(req: Request) {
  try {
    await requireRole(req, ['org_admin']);
  } catch (e) {
    return e as Response;
  }

  try {
    const [lookup, result] = await Promise.all([
      loadGwpLookup(),
      db.execute<{
        action_type: string; refrigerant: string; kg: string; gwp: string | null; first_charge: boolean;
        job_new_system: boolean | null; job_province: string | null; technician_province: string | null;
      }>(sql`
        SELECT g.action_type, g.refrigerant_type AS refrigerant, g.amount AS kg, g.gwp, g.first_charge,
          pj.new_system AS job_new_system, pj.province AS job_province, u.region AS technician_province
        FROM gas_usage_logs g
        LEFT JOIN planner_jobs pj ON pj.id = g.planner_job_id
        LEFT JOIN users u ON u.id = g.technician_id
      `),
    ]);

    const rows = result.rows.map((r) => ({
      actionType: r.action_type,
      refrigerant: r.refrigerant,
      kg: Number(r.kg),
      gwp: r.gwp === null ? null : Number(r.gwp),
      firstCharge: r.first_charge === true,
      jobNewSystem: r.job_new_system,
      jobProvince: r.job_province,
      technicianProvince: r.technician_province,
    }));

    return NextResponse.json(aggregateByWorkKind(rows, lookup, ZIMBABWE_PROVINCES.map((p) => p.name)));
  } catch (err) {
    console.error('[GET /api/admin/refrigerant-analytics/work-kind]', err);
    return NextResponse.json({ error: 'Failed to load the installation and servicing split.' }, { status: 500 });
  }
}
