// Accounts created by e2e/seed.ts. Shared by the specs.
export const PASSWORD = 'E2e-Passw0rd!';

export const USERS = {
  technician: { email: 'tech@e2e.test', name: 'Tendai Moyo', role: 'technician' },
  orgAdmin: { email: 'admin@e2e.test', name: 'Admin Anesu', role: 'org_admin' },
  nouOfficer: { email: 'nou@e2e.test', name: 'Officer Nyasha', role: 'nou_officer' },
  trainer: { email: 'trainer@e2e.test', name: 'Trainer Tariro', role: 'trainer' },
  vendor: { email: 'vendor@e2e.test', name: 'Vendor Farai', role: 'vendor' },
} as const;

export const TECHNICIANS = [
  { name: 'Tendai Moyo', registrationNumber: 'ZIM/TECH/2026/001' },
  { name: 'Chiedza Ncube', registrationNumber: 'ZIM/TECH/2026/002' },
  { name: 'Brighton Sibanda', registrationNumber: 'ZIM/TECH/2026/003' },
  { name: 'Rudo Chikwanha', registrationNumber: 'ZIM/TECH/2026/004' },
] as const;

export const REORDER = { vendorName: 'Cold Chain Supplies', gasType: 'R-290', quantityKg: '25' } as const;

/** A seeded, issued course certificate (see e2e/seed.ts). */
export const CERTIFICATE = { number: 'HEV-E2E000000000001', token: 'verify-e2e-token-0001', course: 'Revocation Course' } as const;
