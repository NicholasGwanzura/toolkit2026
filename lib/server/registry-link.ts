import { inArray, or, sql } from 'drizzle-orm';
import { db } from '@/db/client';
import { technicians, users } from '@/db/schema/index';
import { matchUsersToRegistry } from '@/lib/nou-reconciliation';

/**
 * Gas logs are stored against the login's user id, supplier sales against the registry record's id.
 * This finds the registry record behind each user id, at read time, by email or registration number.
 */
export async function registryIdsForUsers(userIds: string[]): Promise<Map<string, string>> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return new Map();
  const accounts = await db
    .select({ id: users.id, email: users.email, registrationNo: users.registrationNo })
    .from(users)
    .where(inArray(users.id, ids));
  const emails = accounts.map((a) => a.email.trim().toLowerCase()).filter(Boolean);
  const numbers = accounts.map((a) => a.registrationNo?.trim().toLowerCase() ?? '').filter(Boolean);
  const conditions = [
    ...(emails.length ? [inArray(sql`lower(trim(${technicians.email}))`, emails)] : []),
    ...(numbers.length ? [inArray(sql`lower(trim(${technicians.registrationNumber}))`, numbers)] : []),
  ];
  if (conditions.length === 0) return new Map();
  const records = await db
    .select({ id: technicians.id, email: technicians.email, registrationNumber: technicians.registrationNumber })
    .from(technicians)
    .where(or(...conditions));
  return matchUsersToRegistry(accounts, records);
}
