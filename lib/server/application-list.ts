import { and, ilike, inArray, or, type AnyColumn, type SQL } from 'drizzle-orm';
import { escapeLike } from '@/lib/server/sql-like';
import type { ApplicationListQuery } from '@/lib/application-list-query';

/** WHERE clause for an application list: status filter plus a search over the given text columns. */
export function applicationListWhere(
  query: ApplicationListQuery,
  statusColumn: AnyColumn,
  searchColumns: AnyColumn[],
): SQL | undefined {
  const conditions: SQL[] = [];
  if (query.statuses) conditions.push(inArray(statusColumn, query.statuses));
  if (query.search) {
    const like = `%${escapeLike(query.search)}%`;
    conditions.push(or(...searchColumns.map((column) => ilike(column, like)))!);
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}
