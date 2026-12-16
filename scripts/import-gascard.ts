// Enriches the refrigerants table from the UNEP OzonAction Gas Card feed.
// Source: UNEP OzonAction Gas Card / WhatGas (https://www.ozonaction.org/gascard/).
//
// Usage: npx tsx scripts/import-gascard.ts [path/to/gascard.json] [--dry-run]
// With no path the public endpoint is fetched. Safe to re-run: rows are matched by ASHRAE code,
// then CAS number, then name; fields that already hold a value are never replaced by an empty one,
// and WhatGas fields (GWP, ODP, safety group and so on) are only filled when they are empty.
// Gases the table does not have are inserted with ids from 1,000,000 up so they cannot collide with WhatGas ids.
import { config } from 'dotenv';
config({ path: '.env.local' });

import { readFileSync } from 'node:fs';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { refrigerants } from '../db/schema/index';
import {
  GASCARD_ENDPOINT,
  normaliseAshrae,
  normaliseCas,
  parseGasCardItem,
  splitToxicityFlammability,
  type GasCardItem,
  type GasCardRecord,
} from '../lib/gascard/parse';

type Row = typeof refrigerants.$inferSelect;
const GASCARD_ID_BASE = 1_000_000;

const blank = (v: string | null | undefined) => v === null || v === undefined || v.trim() === '';

function buildUpdate(row: Row, rec: GasCardRecord, now: Date): Partial<typeof refrigerants.$inferInsert> {
  const set: Partial<typeof refrigerants.$inferInsert> = { gascardSyncedAt: now, updatedAt: now };
  const fill = <K extends keyof typeof refrigerants.$inferInsert>(key: K, current: string | null | undefined, next: string | null) => {
    if (blank(current) && next) (set as Record<string, unknown>)[key] = next;
  };
  const overwrite = <K extends keyof typeof refrigerants.$inferInsert>(key: K, next: string | null) => {
    if (next) (set as Record<string, unknown>)[key] = next;
  };

  // WhatGas-owned fields: fill gaps only.
  fill('chemicalType', row.chemicalType, rec.chemicalType);
  fill('casCode', row.casCode, rec.casCode);
  fill('hsCode2017', row.hsCode2017, rec.hsCode2017);
  fill('hsCode2022', row.hsCode2022, rec.hsCode2022);
  fill('gwp', row.gwp, rec.gwp);
  fill('odp', row.odp, rec.odp);
  fill('gwpSource', row.gwpSource, rec.gwpSource);
  fill('kigaliGwpValue', row.kigaliGwpValue, rec.kigaliGwp);
  fill('kigaliGwpSource', row.kigaliGwpSource, rec.kigaliGwpSource);
  fill('ashraeSafetyGroup', row.ashraeSafetyGroup, rec.safetyClass);
  const tf = splitToxicityFlammability(rec.toxicityFlammability);
  fill('toxicity', row.toxicity, tf.toxicity);
  fill('flammability', row.flammability, tf.flammability);
  fill('annexGroupName', row.annexGroupName, rec.montrealAnnex);
  if (row.isCtrlMontrealProtocol === null && rec.montrealControlled !== null) set.isCtrlMontrealProtocol = rec.montrealControlled;

  // Gas Card fields: replaced by any non-empty value.
  overwrite('montrealControls', rec.montrealControls);
  overwrite('mainUsage', rec.mainUsage);
  overwrite('temperatureRange', rec.temperatureRange);
  overwrite('temperatureGlide', rec.temperatureGlide);
  overwrite('dangers', rec.dangers);
  if (rec.components.length > 0) set.components = rec.components;
  if (rec.logos.length > 0) set.gascardLogos = rec.logos;

  const existingNames = (row.commonTradeNameList as string[]) ?? [];
  const known = new Set(existingNames.map((n) => n.toLowerCase()));
  const added = rec.tradeNames.filter((n) => !known.has(n.toLowerCase()));
  if (added.length > 0) {
    set.commonTradeNameList = [...existingNames, ...added];
    set.searchText = `${row.searchText} ${added.join(' ').toLowerCase()}`.trim();
  }
  const apps = (row.realApplications as string[]) ?? [];
  if (apps.length === 0 && rec.mainUsage) set.realApplications = [rec.mainUsage];
  return set;
}

function buildInsert(id: number, item: GasCardItem, rec: GasCardRecord, now: Date): typeof refrigerants.$inferInsert {
  const tf = splitToxicityFlammability(rec.toxicityFlammability);
  const type = (rec.chemicalType ?? '').toLowerCase();
  const code = rec.ashraeCode ?? rec.name;
  return {
    id,
    odsName: rec.name || code,
    ashraeCode: rec.ashraeCode,
    chemicalType: rec.chemicalType,
    casCode: rec.casCode,
    commonTradeNameList: rec.tradeNames,
    realApplications: rec.mainUsage ? [rec.mainUsage] : [],
    gwp: rec.gwp,
    gwpSource: rec.gwpSource,
    odp: rec.odp,
    kigaliGwpValue: rec.kigaliGwp,
    kigaliGwpSource: rec.kigaliGwpSource,
    ashraeSafetyGroup: rec.safetyClass,
    toxicity: tf.toxicity,
    flammability: tf.flammability,
    annexGroupName: rec.montrealAnnex,
    isCtrlMontrealProtocol: rec.montrealControlled,
    hsCode2017: rec.hsCode2017,
    hsCode2022: rec.hsCode2022,
    isHFC: rec.logos.includes('HFC'),
    isHCFC: rec.logos.includes('HCFC'),
    isCFC: rec.logos.includes('CFC'),
    isODP: Number(rec.odp) > 0,
    isGWP: Number(rec.gwp) > 0,
    isSingle: rec.components.length === 0 && !rec.logos.includes('BLEND') && !type.includes('blend'),
    components: rec.components,
    montrealControls: rec.montrealControls,
    mainUsage: rec.mainUsage,
    temperatureRange: rec.temperatureRange,
    temperatureGlide: rec.temperatureGlide,
    dangers: rec.dangers,
    gascardLogos: rec.logos,
    gascardSyncedAt: now,
    searchText: [rec.name, rec.ashraeCode, rec.casCode, rec.chemicalType, ...rec.tradeNames]
      .filter((p): p is string => !!p)
      .join(' ')
      .toLowerCase(),
    raw: item as unknown as Record<string, unknown>,
  };
}

async function loadItems(path: string | undefined): Promise<GasCardItem[]> {
  const text = path ? readFileSync(path, 'utf8') : await (await fetch(GASCARD_ENDPOINT)).text();
  const parsed: unknown = JSON.parse(text);
  const list = Array.isArray(parsed) ? parsed : (parsed as { d?: unknown })?.d;
  if (!Array.isArray(list)) throw new Error('Unexpected Gas Card payload: expected an array.');
  return list.filter((i): i is GasCardItem => !!i && typeof (i as GasCardItem).name === 'string' && typeof (i as GasCardItem).data === 'object');
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const items = await loadItems(args.find((a) => !a.startsWith('--')));
  const rows = await db.select().from(refrigerants);

  const byAshrae = new Map<string, Row>();
  const byCas = new Map<string, Row[]>();
  const byName = new Map<string, Row>();
  const index = (row: Row) => {
    if (row.ashraeCode) byAshrae.set(normaliseAshrae(row.ashraeCode), row);
    const cas = normaliseCas(row.casCode);
    if (cas) byCas.set(cas, [...(byCas.get(cas) ?? []), row]);
    if (row.odsName) byName.set(row.odsName.trim().toLowerCase(), row);
  };
  rows.forEach(index);

  let nextId = Math.max(GASCARD_ID_BASE, ...rows.map((r) => r.id + 1));
  const now = new Date();
  let updated = 0;
  let inserted = 0;

  for (const item of items) {
    const rec = parseGasCardItem(item);
    if (!rec.name && !rec.ashraeCode) continue;
    const cas = normaliseCas(rec.casCode);
    const casHits = cas ? byCas.get(cas) ?? [] : [];
    const match =
      (rec.ashraeCode ? byAshrae.get(normaliseAshrae(rec.ashraeCode)) : undefined) ??
      (casHits.length === 1 && !rec.ashraeCode ? casHits[0] : undefined) ??
      byName.get(rec.name.toLowerCase());

    if (match) {
      if (!dryRun) await db.update(refrigerants).set(buildUpdate(match, rec, now)).where(eq(refrigerants.id, match.id));
      updated += 1;
    } else {
      const values = buildInsert(nextId++, item, rec, now);
      if (!dryRun) {
        await db.insert(refrigerants).values(values).onConflictDoNothing();
        index({ ...(values as Row) });
      }
      inserted += 1;
    }
  }

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(refrigerants);
  console.log(`${dryRun ? '[dry run] ' : ''}Gas Card import: ${items.length} items, ${updated} updated, ${inserted} inserted, ${n} rows in table.`);
  console.log('Source: UNEP OzonAction Gas Card / WhatGas');
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
