// Fake dataset for capture_screens.ts. Wipes the target database, so it refuses anything that is not local.
// Account names, emails and the password come from the environment; everyone else here is made up.
import { createHash, randomBytes } from 'node:crypto';
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import * as s from './db/schema/index';
import { hashPassword } from './lib/server/password';

export const ACCOUNT_KEYS = {
  technician: ['TECHNICIAN', 'technician'],
  newTechnician: ['NEW_TECHNICIAN', 'technician'],
  supplier: ['SUPPLIER', 'vendor'],
  admin: ['ADMIN', 'org_admin'],
  nou: ['NOU', 'nou_officer'],
  trainer: ['TRAINER', 'trainer'],
  lecturer: ['LECTURER', 'lecturer'],
  student: ['STUDENT', 'student'],
  contractor: ['CONTRACTOR', 'contractor'],
} as const;
export type AccountKey = keyof typeof ACCOUNT_KEYS;

export function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Copy .env.screens.example to .env.screens and fill it in.`);
  return value;
}

export function accounts() {
  return Object.fromEntries(
    Object.entries(ACCOUNT_KEYS).map(([key, [prefix, role]]) => {
      const email = env(`SCREENS_${prefix}_EMAIL`).toLowerCase();
      if (!email.endsWith('@example.test')) throw new Error(`SCREENS_${prefix}_EMAIL must end in @example.test`);
      return [key, { name: env(`SCREENS_${prefix}_NAME`), email, role }];
    }),
  ) as Record<AccountKey, { name: string; email: string; role: (typeof ACCOUNT_KEYS)[AccountKey][1] }>;
}

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const sha = (t: string) => createHash('sha256').update(t).digest('hex');
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000);
const date = (offset: number) => day(offset).toISOString().slice(0, 10);

export async function seed() {
  const url = env('SCREENS_DATABASE_URL');
  const host = new URL(url).hostname;
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) throw new Error(`Refusing to wipe a non-local database (${host}).`);

  const who = accounts();
  const pool = new Pool({ connectionString: url, max: 1 });
  const db = drizzle(pool, { schema: s });
  try {
    const tables = await db.execute<{ tablename: string }>(sql`select tablename from pg_tables where schemaname = 'public'`);
    await db.execute(sql.raw(`TRUNCATE ${tables.rows.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`));

    const passwordHash = await hashPassword(env('SCREENS_PASSWORD'));
    const ids = Object.fromEntries(Object.keys(who).map((k, i) => [k, uid(i + 1)])) as Record<AccountKey, string>;
    await db.insert(s.users).values(
      (Object.keys(who) as AccountKey[]).map((k) => ({
        id: ids[k], ...who[k], passwordHash, region: 'Harare', status: 'active' as const,
        registrationNo: k === 'technician' ? 'ZIM/TECH/2026/001' : k === 'newTechnician' ? 'ZIM/TECH/2026/002' : null,
      })),
    );

    const people = [
      { name: who.technician.name, province: 'Harare', district: 'Harare', spec: 'Commercial Refrigeration', email: who.technician.email },
      { name: who.newTechnician.name, province: 'Bulawayo', district: 'Bulawayo', spec: 'Domestic Refrigeration', email: who.newTechnician.email },
      { name: 'Brian Placeholder', province: 'Manicaland', district: 'Mutare', spec: 'Air Conditioning', email: 'brian@example.test' },
      { name: 'Rita Specimen', province: 'Midlands', district: 'Gweru', spec: 'Industrial Refrigeration', email: 'rita@example.test' },
      { name: 'Dumi Demoson', province: 'Masvingo', district: 'Masvingo', spec: 'Commercial Refrigeration', email: 'dumi@example.test' },
      { name: 'Faith Fixture', province: 'Harare', district: 'Harare', spec: 'Air Conditioning', email: 'faith@example.test' },
    ];
    await db.insert(s.technicians).values(
      people.map((p, i) => ({
        id: uid(100 + i), name: p.name, nationalId: `00-000000${i}X00`,
        registrationNumber: `ZIM/TECH/2026/00${i + 1}`, region: p.province, province: p.province, district: p.district,
        contactNumber: `+263 70 000 000${i}`, email: p.email, specialization: p.spec,
        employmentStatus: 'employed' as const, employer: 'Example Cooling (Pvt) Ltd',
        refrigerantsHandled: i % 2 ? ['R-32', 'R-410A'] : ['R-290', 'R-134a'],
        certifications: [{ name: 'Good Refrigeration Practice', issuingBody: 'Example Institute', certificateNumber: `EX-00${i}`, issueDate: date(-200), expiryDate: date(500), status: 'valid' }],
        registrationDate: date(-200), expiryDate: date(i === 4 ? -10 : i === 3 ? 20 : 400),
        status: (i === 4 ? 'inactive' : 'active') as 'active' | 'inactive',
      })),
    );
    await db.insert(s.memberships).values(
      [0, 2, 3].map((i) => ({
        technicianId: uid(100 + i), membershipNumber: `HVZ-TEST-00${i + 1}`, province: people[i].province,
        startDate: date(-100), expiryDate: date(i === 3 ? 20 : 265), approvedBy: who.admin.name, approvedAt: day(-100),
      })),
    );

    const refrigerant = (id: number, code: string, name: string, gwp: string, safety: string, hfc: boolean) => ({
      id, ashraeCode: code, odsName: name, gwp, odp: '0', ashraeSafetyGroup: safety, chemicalType: hfc ? 'HFC' : 'Natural',
      isHFC: hfc, isGWP: true, isSingle: true, searchText: `${code} ${name}`.toLowerCase(), raw: {},
      detailFetchedAt: new Date(), lastUpdated: new Date(),
    });
    await db.insert(s.refrigerants).values([
      refrigerant(1, 'R-290', 'Propane', '3', 'A3', false),
      refrigerant(2, 'R-32', 'Difluoromethane', '675', 'A2L', true),
      refrigerant(3, 'R-134a', '1,1,1,2-Tetrafluoroethane', '1430', 'A1', true),
      refrigerant(4, 'R-744', 'Carbon dioxide', '1', 'A1', false),
    ]);

    const checklist = ['Pressure test completed', 'Leak check completed', 'Site safety signage fitted'].map((text, i) => ({
      id: `item-${i}`, text, category: 'Safety', checked: true, source: null,
    }));
    const snapshot = { checklistType: 'installation' as const, completedItems: 3, totalItems: 3, completedAt: new Date().toISOString(), items: checklist };
    // A 1x1 placeholder photo so the evidence checks have something to show.
    const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    await db.insert(s.installations).values([201, 202].map((n, i) => ({
      id: uid(n), technicianId: ids.technician, technicianName: who.technician.name,
      clientName: i ? 'Sample Butchery' : 'Example Cold Storage', location: `${i + 1} Test Road, Harare`,
      jobDetails: 'Installed a 20 m2 cold room with R-290 condensing unit.', floorSpace: '20 m2', jobType: 'COLD_ROOM' as const,
      sector: 'commercial' as const, images: [photo], checklistSnapshot: snapshot,
    })));

    const coc = {
      technicianId: ids.technician, technicianName: who.technician.name, location: '3 Test Road, Harare',
      equipmentType: 'Cold room', installationDate: date(-30), checklistSnapshot: snapshot, complianceCheck: true,
      sector: 'commercial' as const, refrigerantCode: 'R-404A', chargeKg: '12.00', evidenceImages: [photo],
    };
    await db.insert(s.cocRequests).values([
      { ...coc, certificateNumber: 'COC-TEST0001', clientName: 'Demo Dairy', status: 'approved' as const, verificationToken: 'screens-coc-token', reviewedBy: who.admin.name, reviewedAt: day(-20), issuedDate: date(-20) },
      { ...coc, certificateNumber: 'COC-TEST0002', clientName: 'Placeholder Foods', status: 'submitted' as const },
    ]);

    await db.insert(s.plannerJobs).values(
      ['completed', 'completed', 'scheduled', 'in-progress', 'follow-up'].map((status, i) => ({
        clientId: `client-${i}`, clientName: ['Demo Dairy', 'Sample Butchery', 'Example Supermarket', 'Test Clinic', 'Placeholder Hotel'][i],
        location: `${i + 4} Test Road, Harare`, province: 'Harare', district: 'Harare', technicianId: ids.technician,
        technicianName: who.technician.name, jobType: 'COLD_ROOM', refrigerantClass: 'A3', refrigerantType: 'R-290',
        amount: '1.200', scheduledDate: date([-20, -8, 2, 0, 5][i]), status: status as 'completed',
      })),
    );
    await db.insert(s.gasUsageLogs).values(
      ['Recovery', 'Leak Repair', 'Charging', 'Recovery'].map((actionType, i) => ({
        technicianId: ids.technician, technicianName: who.technician.name, clientName: 'Demo Dairy', location: 'Harare',
        jobType: 'COLD_ROOM', refrigerantType: i % 2 ? 'R-32' : 'R-290', refrigerantClass: i % 2 ? 'A2L' : 'A3',
        amount: String(1 + i * 0.5), actionType, timestamp: day(-3 * i - 1), gwp: i % 2 ? '675' : '3',
      })),
    );
    await db.insert(s.equipmentRecords).values(
      ['overdue', 'due-soon', 'normal'].map((status, i) => ({
        equipmentId: `EQ-TEST-${i + 1}`, clientName: ['Demo Dairy', 'Sample Butchery', 'Test Clinic'][i], manufacturer: 'Examplefrost',
        model: `EF-${i + 1}00`, province: 'Harare', refrigerantType: 'R-290', ashraeSafetyClass: 'A3',
        lastServiceDate: date(-180), nextServiceDue: date([-10, 7, 90][i]), status: status as 'normal',
        technicianId: ids.technician, technicianName: who.technician.name,
      })),
    );
    await db.insert(s.occupationalAccidents).values({
      technicianId: ids.technician, technicianName: who.technician.name, date: date(-15), jobSite: '4 Test Road, Harare',
      clientName: 'Sample Butchery', severity: 'Medium', description: 'Minor cold burn while disconnecting a gauge hose.', refrigerantInvolved: 'R-290',
    });

    const course = {
      lecturerId: ids.trainer, lecturerName: who.trainer.name,
      modules: [
        { title: 'Safe handling of A3 refrigerants', content: 'Ventilate the area, remove ignition sources and use rated tools.', minutes: 15 },
        { title: 'Recovery and leak checking', content: 'Recover the charge before opening the circuit, then pressure test.', minutes: 20 },
      ],
      examQuestions: [
        { id: 'q1', type: 'choice', text: 'What is the safety class of R-290?', options: ['A1', 'A2L', 'A3'], correctIndex: 2, moduleIndex: 0 },
        { id: 'q2', type: 'choice', text: 'What do you do before opening the circuit?', options: ['Recover the charge', 'Vent to air'], correctIndex: 0, moduleIndex: 1 },
      ],
    };
    await db.insert(s.courses).values([
      { ...course, id: uid(301), title: 'Natural Refrigerants Basics', description: 'Handle hydrocarbon refrigerants safely.', status: 'approved' as const },
      { ...course, id: uid(302), title: 'Leak Detection Practice', description: 'Find and fix leaks.', status: 'pending_nou' as const },
      { ...course, id: uid(303), title: 'Heat Pump Servicing (draft)', description: 'Draft course.', status: 'draft' as const },
    ]);
    await db.insert(s.courseEnrollments).values([ids.technician, ids.student].map((userId) => ({ courseId: uid(301), userId })));
    await db.insert(s.examSubmissions).values({
      courseId: uid(301), courseTitle: 'Natural Refrigerants Basics', studentId: ids.technician, studentName: who.technician.name,
      score: '100', passed: true, status: 'graded', gradedAt: day(-40),
    });
    await db.insert(s.trainingSessions).values({
      title: 'Hydrocarbon Safety Workshop', summary: 'One day practical session.', venue: 'Example Training Centre', province: 'Harare',
      startDate: day(14), endDate: day(15), feeUsd: '0', seats: 20, seatsRemaining: 12, trainerName: who.trainer.name,
      trainerEmail: who.trainer.email, status: 'open', trainingType: 'practical', host: 'hevacraz',
    });
    await db.insert(s.trainingSessions).values([
      {
        title: 'Refrigerant Phase-Down Briefing', summary: 'Half day briefing on the HFC phase-down schedule.', venue: 'Example Ministry Boardroom', province: 'Harare',
        startDate: day(21), endDate: day(21.25), feeUsd: '0', seats: 60, seatsRemaining: 40, trainerName: who.trainer.name,
        trainerEmail: who.trainer.email, status: 'open', trainingType: 'awareness', host: 'nou',
      },
      {
        title: 'Heat Pump Servicing Course', summary: 'Classroom course at a partner polytechnic.', venue: 'Example Polytechnic', province: 'Bulawayo',
        startDate: day(28), endDate: day(30), feeUsd: '0', seats: 25, seatsRemaining: 25, trainerName: who.trainer.name,
        trainerEmail: who.trainer.email, status: 'open', trainingType: 'course', host: 'partner',
      },
    ]);
    await db.insert(s.trainerCertificateRequests).values({
      technicianId: uid(102), technicianName: 'Brian Placeholder', technicianRegistrationNumber: 'ZIM/TECH/2026/003',
      technicianCompany: 'Example Cooling (Pvt) Ltd', trainerName: who.trainer.name, trainerEmail: who.trainer.email,
      courseTitle: 'Natural Refrigerants Basics', examDate: date(-5), theoryScore: 82, practicalScore: 88, overallScore: 85,
    });

    await db.insert(s.technicianApplications).values(
      ['submitted', 'under-review', 'rejected'].map((status, i) => ({
        id: uid(401 + i), name: ['Alex Applicant', 'Bola Applicant', 'Chip Applicant'][i], nationalId: `00-100000${i}X00`,
        registrationNumber: `ZIM/TECH/2026/10${i}`, email: `applicant${i}@example.test`, contactNumber: `+263 70 000 010${i}`,
        province: 'Harare', district: 'Harare', region: 'Harare', specialization: 'Air Conditioning', yearsExperience: 3 + i,
        status: status as 'submitted',
      })),
    );
    // Two-step approval: HEVACRAZ (the seeded admin) has recommended these; the NOU decides next.
    const recommended = {
      status: 'pending-nou' as const, hevacrazRecommendedById: ids.admin, hevacrazRecommendedBy: who.admin.name,
      hevacrazRecommendedAt: day(-1), hevacrazReason: 'Documents checked and match the application.',
    };
    await db.insert(s.technicianApplications).values({
      id: uid(404), name: 'Dana Recommended', nationalId: '00-1000009X00', registrationNumber: 'ZIM/TECH/2026/109',
      email: 'recommended-tech@example.test', contactNumber: '+263 70 000 0109', province: 'Harare', district: 'Harare', region: 'Harare',
      specialization: 'Refrigeration', yearsExperience: 6, ...recommended,
    });
    await db.insert(s.studentApplications).values({
      firstName: 'Stella', lastName: 'Applicant', email: 'stella@example.test', phone: '+263 70 000 0201', polytech: 'Example Polytechnic',
      fieldOfStudy: 'Refrigeration', studentIdNumber: 'EX-2026-01', enrolmentYear: 2026,
    });
    const seededSuppliers = await db.insert(s.supplierApplications).values([
      { companyName: who.supplier.name, contactName: 'Sam Supplier', email: who.supplier.email, phone: '+263 70 000 0301', province: 'Harare', city: 'Harare', address: '10 Test Road', refrigerantsSupplied: ['R-290', 'R-32'], status: 'approved' as const },
      { companyName: 'Recommended Cooling Supplies', contactName: 'Rae Recommended', email: 'recommended-supplier@example.test', phone: '+263 70 000 0303', province: 'Harare', city: 'Harare', address: '12 Test Road', refrigerantsSupplied: ['R-600a'], ...recommended },
      { companyName: 'Placeholder Gases', contactName: 'Pat Placeholder', email: 'gases@example.test', phone: '+263 70 000 0302', province: 'Bulawayo', city: 'Bulawayo', address: '11 Test Road', refrigerantsSupplied: ['R-134a'], status: 'submitted' as const },
    ]).returning({ id: s.supplierApplications.id, email: s.supplierApplications.email });
    // KYC documents for each seeded supplier: tiny placeholder PDFs, so the download links work.
    const placeholderPdf = Buffer.from('%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
    const kycTypes = ['certificate_of_incorporation', 'tax_clearance', 'proof_of_address'] as const;
    await db.insert(s.applicationDocuments).values(seededSuppliers.flatMap((app) => kycTypes.map((docType) => ({
      entityType: 'supplier_application', entityId: app.id, fileName: `${docType.replace(/_/g, '-')}.pdf`,
      fileType: 'application/pdf', sizeBytes: placeholderPdf.length, data: placeholderPdf, docType,
    }))));
    // The supplier HEVACRAZ recommended has had a satisfactory site visit, as the gate requires.
    const recommendedSupplier = seededSuppliers.find((app) => app.email === 'recommended-supplier@example.test');
    if (recommendedSupplier) {
      await db.insert(s.supplierSiteVisits).values({
        supplierApplicationId: recommendedSupplier.id, visitDate: day(-3).toISOString().slice(0, 10), officerName: who.admin.name,
        recordedById: ids.admin, recordedBy: who.admin.name, outcome: 'satisfactory',
        notes: 'Warehouse and cylinder storage match the application. Recovery equipment on site.',
      });
    }
    await db.insert(s.contractorApplications).values({ email: who.contractor.email, region: 'Harare', invitedBy: who.admin.email });
    await db.insert(s.registrationApplications).values({
      role: 'trainer', firstName: 'Terry', lastName: 'Applicant', email: 'terry@example.test', phone: '+263 70 000 0401', region: 'Harare',
      experienceSummary: 'Five years teaching refrigeration practice.',
    });
    await db.insert(s.registrationApplications).values({
      role: 'contractor', firstName: 'Cory', lastName: 'Recommended', email: 'recommended-contractor@example.test', phone: '+263 70 000 0402', region: 'Harare',
      organisation: 'Example Installations', experienceSummary: 'Ten years installing commercial cold rooms.',
      details: { tradeSpecialization: 'Cold rooms', teamSize: 8, servicesOffered: ['Installation', 'Servicing'] }, ...recommended,
    });

    await db.insert(s.supplierReorders).values(
      ['pending_hevacraz', 'pending_nou', 'approved'].map((status, i) => ({
        vendorId: ids.supplier, vendorName: who.supplier.name, gasType: ['R-290', 'R-32', 'R-134a'][i], quantityKg: String(25 + i * 15),
        purpose: 'Restock for the servicing season', status: status as 'approved',
      })),
    );
    await db.insert(s.supplierLedger).values(
      [0, 1, 2, 3].map((i) => ({
        supplierEmail: who.supplier.email, supplierName: who.supplier.name, direction: (i ? 'sale' : 'purchase') as 'sale',
        technicianId: i ? uid(100) : null, technicianRegistrationNumber: i ? 'ZIM/TECH/2026/001' : null,
        counterpartyName: i ? who.technician.name : 'Example Importers', counterpartyType: (i ? 'technician' : 'importer') as 'technician',
        province: 'Harare', refrigerant: i % 2 ? 'R-290' : 'R-32', quantityKg: String(i ? 5 * i : 100), unitPriceUsd: '12.00',
        totalValueUsd: String((i ? 5 * i : 100) * 12), invoiceNumber: `INV-TEST-${i}`, transactionDate: day(-7 * i - 1),
        referenceMonth: date(-7 * i - 1).slice(0, 7), reportedToNou: i < 2,
      })),
    );
    await db.insert(s.supplierComplianceApplications).values({
      supplierEmail: who.supplier.email, supplierName: who.supplier.name, certificateType: 'nou-reporting', monthCoverage: date(0).slice(0, 7), contactPerson: 'Sam Supplier',
    });
    await db.insert(s.rewardRedemptions).values({
      userId: ids.technician, userName: who.technician.name, userEmail: who.technician.email, userRole: 'technician',
      rewardId: '1', rewardTitle: 'Tool voucher', pointsCost: 100,
    });
    await db.insert(s.emailLog).values(
      ['delivered', 'sent', 'bounced'].map((status, i) => ({
        emailType: 'application_received', recipientEmail: `applicant${i}@example.test`, subject: 'We received your application',
        relatedLabel: ['Alex Applicant', 'Bola Applicant', 'Chip Applicant'][i], status: status as 'sent',
      })),
    );
    await db.insert(s.applicationAuditLog).values({
      entityType: 'technician_application', entityId: uid(402), action: 'status_changed', previousStatus: 'submitted',
      newStatus: 'under-review', performedBy: who.admin.email, performedByRole: 'org_admin',
    });

    // Single-use links, so the invite, reset and email-confirmation screens can be walked.
    const tokens = { invite: randomBytes(24).toString('base64url'), reset: randomBytes(32).toString('base64url'), verify: randomBytes(32).toString('base64url') };
    await db.insert(s.invites).values({ email: 'invitee@example.test', role: 'lecturer', region: 'Harare', token: tokens.invite, invitedBy: who.admin.email, expiresAt: day(7) });
    await db.insert(s.passwordResetTokens).values({ userId: ids.lecturer, tokenHash: sha(tokens.reset), expiresAt: new Date(Date.now() + 25 * 60_000) });
    await db.insert(s.emailVerifications).values({ entityType: 'technician_application', entityId: uid(401), email: 'applicant0@example.test', tokenHash: sha(tokens.verify), expiresAt: day(2) });

    return { ids, tokens, technicianId: uid(100), courseId: uid(301), draftCourseId: uid(303), applicationId: uid(401), refrigerantId: 1 };
  } finally {
    await pool.end();
  }
}
