import { db } from '@/db/client';
import { refrigerants } from '@/db/schema/index';
import { buildGwpLookup, type GwpLookup } from '@/lib/gwp-catalogue';

export async function loadGwpLookup(): Promise<GwpLookup> {
  const rows = await db
    .select({ ashraeCode: refrigerants.ashraeCode, odsName: refrigerants.odsName, gwp: refrigerants.gwp })
    .from(refrigerants);
  return buildGwpLookup(rows);
}
