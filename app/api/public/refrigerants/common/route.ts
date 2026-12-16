import { NextResponse } from 'next/server';
import { inArray } from 'drizzle-orm';
import { db } from '@/db/client';
import { refrigerants } from '@/db/schema/index';
import { publicLookupLimit } from '@/lib/server/rate-limit';
import { COMMON_SUPPLIER_GASES, gasFamily } from '@/lib/supplier-gases';

/**
 * The refrigerants most traded in Zimbabwe, pre-pulled from the WhatGas registry so the supplier
 * registration form can show them ready to tick, with their type, use, GWP and safety group.
 * Public like /api/public/refrigerants: WhatGas is itself a public UNEP database.
 */
export async function GET(req: Request) {
  const limited = await publicLookupLimit(req, 'refrigerants');
  if (limited) return limited;

  const rows = await db.select().from(refrigerants).where(inArray(refrigerants.ashraeCode, [...COMMON_SUPPLIER_GASES]));

  // WhatGas can hold more than one record per ASHRAE code; keep the one with the most detail.
  const best = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const code = row.ashraeCode!;
    const current = best.get(code);
    const score = (r: typeof row) => (r.realApplications as unknown[]).length + (r.gwp ? 1 : 0) + (r.ashraeSafetyGroup ? 1 : 0);
    if (!current || score(row) > score(current)) best.set(code, row);
  }

  const data = COMMON_SUPPLIER_GASES.flatMap((code) => {
    const r = best.get(code);
    if (!r) return [];
    return [{
      id: r.id,
      code,
      name: (r.chemicalNameList as string[])[0] ?? r.odsName ?? null,
      chemicalType: r.chemicalType?.trim() ?? null,
      family: gasFamily(r.chemicalType),
      uses: r.realApplications as string[],
      gwp: r.gwp,
      safetyGroup: r.ashraeSafetyGroup,
    }];
  });

  return NextResponse.json({ data }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
