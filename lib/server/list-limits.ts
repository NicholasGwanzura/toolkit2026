/**
 * Upper bound on rows a list endpoint returns in one response, so one request can never pull an
 * entire growing table into memory. The pages that use these lists still load them whole, so this
 * is a safety ceiling rather than pagination. Raise it only together with real paging.
 */
export const MAX_LIST_ROWS = 5000;

/**
 * Trims a result fetched with `.limit(MAX_LIST_ROWS + 1)` to the cap and reports whether rows were
 * dropped, so the route can send `X-Result-Truncated: true` and clients can tell the list is partial.
 */
export function capRows<T>(rows: T[]): { rows: T[]; headers: Record<string, string> } {
  if (rows.length <= MAX_LIST_ROWS) return { rows, headers: {} };
  return { rows: rows.slice(0, MAX_LIST_ROWS), headers: { 'X-Result-Truncated': 'true' } };
}
