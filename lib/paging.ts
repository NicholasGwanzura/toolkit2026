// Shared page/pageSize handling for list endpoints. Pure, so it can be tested and used on both sides.

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
const MAX_PAGE = 10_000;

export interface Paging {
  page: number;
  pageSize: number;
  offset: number;
}

/** The shape every paged list responds with. */
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Reads `page` / `pageSize` from a URL. Returns null when neither is present, so a route can keep
 * answering callers that never asked for paging with the plain (capped) list.
 */
export function parsePaging(params: URLSearchParams, defaultSize = DEFAULT_PAGE_SIZE): Paging | null {
  if (!params.has('page') && !params.has('pageSize')) return null;
  const rawPage = Math.floor(Number(params.get('page')));
  const rawSize = Math.floor(Number(params.get('pageSize')));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.min(rawPage, MAX_PAGE) : 1;
  const pageSize = Number.isFinite(rawSize) && rawSize >= 1 ? Math.min(rawSize, MAX_PAGE_SIZE) : defaultSize;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
}

export function pagedBody<T>(items: T[], total: number, paging: Paging): Paged<T> {
  return { items, total, page: paging.page, pageSize: paging.pageSize };
}
