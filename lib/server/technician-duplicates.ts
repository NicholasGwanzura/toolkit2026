import { eq, or } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicianApplications, technicians, users } from '@/db/schema/index';

export interface RegistryMatch { id: string; registrationNumber: string; name: string }

export type DuplicateCheck =
  | { outcome: 'new' }
  | { outcome: 'link'; existing: RegistryMatch }
  | { outcome: 'conflict'; body: { error: string; code?: string; existing?: RegistryMatch } };

/**
 * Looks for an existing registry record or login for the applicant. Run when HEVACRAZ recommends
 * (so duplicates are settled at step 1) and again when the NOU approves, in case anything changed.
 */
export async function checkTechnicianDuplicates(
  app: typeof technicianApplications.$inferSelect,
  linkToExisting: boolean,
): Promise<DuplicateCheck> {
  const [existingTechnician] = await db.select({ id: technicians.id, registrationNumber: technicians.registrationNumber, name: technicians.name, email: technicians.email })
    .from(technicians)
    .where(or(eq(technicians.email, app.email), eq(technicians.nationalId, app.nationalId), eq(technicians.registrationNumber, app.registrationNumber)))
    .limit(1);
  if (existingTechnician) {
    // The same person, already on the registry (for example from the census import), applied again.
    // The applicant's confirmed email matching the record is what proves it is the same person.
    const sameEmail = !!existingTechnician.email && existingTechnician.email.trim().toLowerCase() === app.email.trim().toLowerCase();
    const match = { id: existingTechnician.id, registrationNumber: existingTechnician.registrationNumber, name: existingTechnician.name };
    if (linkToExisting && sameEmail) return { outcome: 'link', existing: match };
    return {
      outcome: 'conflict',
      body: {
        error: `${existingTechnician.name} is already on the registry as ${existingTechnician.registrationNumber}. ${sameEmail
          ? 'Recommend and link this application to that record, so no duplicate is created.'
          : 'The email on that record is different, so it cannot be linked automatically. Check the details, then update the registry record.'}`,
        code: sameEmail ? 'registry-match' : 'registry-conflict',
        existing: match,
      },
    };
  }

  const [existingUser] = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.email, app.email)).limit(1);
  if (existingUser) return { outcome: 'conflict', body: { error: `A ${existingUser.role} user account already exists for this email.` } };
  return { outcome: 'new' };
}
