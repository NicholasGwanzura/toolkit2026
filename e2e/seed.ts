// Deterministic dataset for the Playwright suite. Uses the node-postgres driver (the app's own),
// not the Neon HTTP driver that db/seed.ts needs. Run with `npm run test:e2e:seed`.
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import * as schema from '../db/schema/index';
import { hashPassword } from '../lib/server/password';
import { CERTIFICATE, PASSWORD, REORDER, TECHNICIANS, USERS } from './users';

const connectionString = process.env.DATABASE_URL ?? 'postgres://postgres@localhost:5544/coolpro_e2e';
const host = new URL(connectionString).hostname;
if (!['localhost', '127.0.0.1', '::1', 'postgres'].includes(host)) {
  console.error(`[e2e/seed] refusing to truncate a non-local database (${host}).`);
  process.exit(1);
}

const ID = {
  tech: '00000000-0000-4000-8000-0000000000e1',
  admin: '00000000-0000-4000-8000-0000000000e2',
  nou: '00000000-0000-4000-8000-0000000000e3',
  trainer: '00000000-0000-4000-8000-0000000000e4',
  vendor: '00000000-0000-4000-8000-0000000000e5',
  reorder: '00000000-0000-4000-8000-0000000000f1',
  installation: '00000000-0000-4000-8000-0000000000f2',
};

const pool = new Pool({ connectionString, max: 1 });
const db = drizzle(pool, { schema });

async function main() {
  // Wipe every app table (not the migration journal in the "drizzle" schema).
  const tables = await db.execute<{ tablename: string }>(sql`select tablename from pg_tables where schemaname = 'public'`);
  const names = tables.rows.map((t) => `"${t.tablename}"`);
  if (names.length > 0) await db.execute(sql.raw(`TRUNCATE ${names.join(', ')} RESTART IDENTITY CASCADE`));

  const passwordHash = await hashPassword(PASSWORD);
  const user = (id: string, u: { email: string; name: string; role: (typeof USERS)[keyof typeof USERS]['role'] }, extra = {}) => ({
    id, email: u.email, name: u.name, role: u.role as typeof schema.users.$inferInsert.role,
    passwordHash, region: 'Harare', status: 'active' as const, ...extra,
  });
  await db.insert(schema.users).values([
    user(ID.tech, USERS.technician, { registrationNo: TECHNICIANS[0].registrationNumber }),
    user(ID.admin, USERS.orgAdmin),
    user(ID.nou, USERS.nouOfficer),
    user(ID.trainer, USERS.trainer),
    user(ID.vendor, USERS.vendor),
  ]);

  const today = new Date();
  const nextYear = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()).toISOString().slice(0, 10);
  await db.insert(schema.technicians).values(
    TECHNICIANS.map((t, i) => ({
      name: t.name,
      nationalId: `63-00000${i}A63`,
      registrationNumber: t.registrationNumber,
      region: 'Harare',
      province: 'Harare',
      district: 'Harare',
      contactNumber: `+26377000000${i}`,
      email: `registry${i}@e2e.test`,
      specialization: 'Commercial Refrigeration',
      employmentStatus: 'employed' as const,
      refrigerantsHandled: ['R-290'],
      registrationDate: '2026-01-15',
      expiryDate: nextYear,
      status: 'active' as const,
    })),
  );

  // A finished installation with a fully ticked checklist: the precondition for a COC request.
  const items = ['Pressure test completed', 'Leak check completed', 'Site safety signage fitted'].map((text, i) => ({
    id: `item-${i}`, text, category: 'Safety', checked: true, source: null,
  }));
  await db.insert(schema.installations).values({
    id: ID.installation,
    technicianId: ID.tech,
    technicianName: USERS.technician.name,
    clientName: 'Mbare Cold Storage',
    location: '12 Fife Avenue, Harare',
    jobDetails: 'Installed a 20 m2 cold room with R-290 condensing unit.',
    floorSpace: '20 m2',
    jobType: 'COLD_ROOM',
    checklistSnapshot: {
      checklistType: 'installation', completedItems: items.length, totalItems: items.length,
      completedAt: new Date().toISOString(), items,
    },
  });

  // A vendor reorder waiting for the first (HEVACRAZ) review.
  await db.insert(schema.supplierReorders).values({
    id: ID.reorder,
    vendorId: ID.vendor,
    vendorName: REORDER.vendorName,
    gasType: REORDER.gasType,
    quantityKg: REORDER.quantityKg,
    purpose: 'Restock for the winter servicing season',
    reorderType: 'purchase',
    status: 'pending_hevacraz',
  });

  // Two supplier compliance requests for the admin review spec.
  await db.insert(schema.supplierComplianceApplications).values(
    ['2026-10', '2026-11'].map((monthCoverage) => ({
      supplierEmail: USERS.vendor.email,
      supplierName: USERS.vendor.name,
      certificateType: 'nou-reporting' as const,
      monthCoverage,
      contactPerson: 'Farai',
      supportingSummary: 'Monthly NOU report attached to the ledger.',
    })),
  );

  // One issued certificate the revocation spec can check, revoke and re-check.
  const [holder] = await db.select().from(schema.technicians).limit(1);
  const issuedAt = new Date();
  await db.insert(schema.trainerCertificateRequests).values({
    technicianId: holder.id,
    technicianName: holder.name,
    technicianRegistrationNumber: holder.registrationNumber,
    technicianCompany: 'E2E Cooling',
    trainerName: USERS.trainer.name,
    trainerEmail: USERS.trainer.email,
    courseTitle: 'Revocation Course',
    examDate: issuedAt.toISOString().slice(0, 10),
    theoryScore: 80,
    practicalScore: 80,
    overallScore: 80,
    status: 'issued',
    issuedAt,
    expiresAt: new Date(Date.UTC(issuedAt.getUTCFullYear() + 2, issuedAt.getUTCMonth(), Math.min(issuedAt.getUTCDate(), 28))),
    certificateNumber: CERTIFICATE.number,
    verificationToken: CERTIFICATE.token,
  });

  console.log('[e2e/seed] database seeded');
}

main()
  .catch((err) => { console.error('[e2e/seed] failed', err); process.exitCode = 1; })
  .finally(() => pool.end());
