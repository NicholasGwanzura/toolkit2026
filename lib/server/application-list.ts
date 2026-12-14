import { and, desc, eq, ilike, inArray, or, sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { db } from '@/db/client';
import { emailLog } from '@/db/schema/index';
import type { ApplicationEntityType } from '@/lib/server/email-verification';
import { escapeLike } from '@/lib/server/sql-like';
import type { ApplicationListQuery } from '@/lib/application-list-query';

/** WHERE clause for an application list: status filter plus a search over the given text columns. */
export function applicationListWhere(
  query: ApplicationListQuery,
  statusColumn: AnyColumn,
  searchColumns: AnyColumn[],
  verification?: { entityType: ApplicationEntityType; idColumn: AnyColumn },
): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.statuses) conditions.push(inArray(statusColumn, query.statuses));
  if (query.emailState && verification) {
    // Same rule as pendingVerificationIds: unconfirmed means a link was sent and none was ever used.
    const { entityType, idColumn } = verification;
    const pending = sql`(exists (select 1 from email_verifications v where v.entity_type = ${entityType} and v.entity_id = ${idColumn} and v.verified_at is null)
      and not exists (select 1 from email_verifications v where v.entity_type = ${entityType} and v.entity_id = ${idColumn} and v.verified_at is not null))`;
    conditions.push(query.emailState === 'unconfirmed' ? pending : sql`not ${pending}`);
  }
  if (query.search) {
    const like = `%${escapeLike(query.search)}%`;
    conditions.push(or(...searchColumns.map((column) => ilike(column, like)))!);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

export interface LastConfirmationEmail {
  status: string;
  sentAt: string;
}

/**
 * The delivery status of the most recent confirmation email for each given application, so an admin
 * can see that a link bounced rather than guess why an applicant never confirmed.
 */
export async function lastConfirmationEmails(
  entityType: ApplicationEntityType,
  ids: string[],
): Promise<Map<string, LastConfirmationEmail>> {
  const result = new Map<string, LastConfirmationEmail>();
  if (ids.length === 0) return result;
  const rows = await db
    .select({ id: emailLog.relatedEntityId, status: emailLog.status, sentAt: emailLog.sentAt })
    .from(emailLog)
    .where(and(
      eq(emailLog.emailType, 'application_verification'),
      eq(emailLog.relatedEntityType, entityType),
      inArray(emailLog.relatedEntityId, ids),
    ))
    .orderBy(desc(emailLog.sentAt));
  for (const row of rows) {
    if (row.id && !result.has(row.id)) result.set(row.id, { status: row.status, sentAt: row.sentAt.toISOString() });
  }
  return result;
}
