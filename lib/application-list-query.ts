import { parsePaging, type Paging } from '@/lib/paging';

// Filters for the admin application lists (technician, student, supplier, registration).

export const APPLICATION_STATUS_FILTERS = ['open', 'submitted', 'under-review', 'approved', 'rejected', 'all'] as const;
export type ApplicationStatusFilter = (typeof APPLICATION_STATUS_FILTERS)[number];

export interface ApplicationListQuery {
  /** Null when the caller did not ask for paging: answer with the plain capped list. */
  paging: Paging | null;
  /** Statuses to include, or undefined for all of them. "open" means submitted and under review. */
  statuses?: Array<'submitted' | 'under-review' | 'approved' | 'rejected'>;
  search?: string;
}

export function parseApplicationListQuery(params: URLSearchParams): ApplicationListQuery {
  const raw = params.get('status')?.trim();
  const filter = APPLICATION_STATUS_FILTERS.find((s) => s === raw);
  const statuses: ApplicationListQuery['statuses'] =
    filter === 'open' ? ['submitted', 'under-review']
    : filter && filter !== 'all' ? [filter]
    : undefined;
  const search = params.get('q')?.trim().slice(0, 100) || undefined;
  return { paging: parsePaging(params), statuses, search };
}
