import { parsePaging, type Paging } from '@/lib/paging';

// Filters for the admin application lists (technician, student, supplier, registration).

export const APPLICATION_STATUS_FILTERS = ['open', 'awaiting-email', 'submitted', 'under-review', 'pending-nou', 'approved', 'rejected', 'all'] as const;
export type ApplicationStatusFilter = (typeof APPLICATION_STATUS_FILTERS)[number];

export interface ApplicationListQuery {
  /** Null when the caller did not ask for paging: answer with the plain capped list. */
  paging: Paging | null;
  /** Statuses to include, or undefined for all of them. "open" means submitted and under review: work waiting for HEVACRAZ. pending-nou is the National Ozone Unit's queue and is not counted as open here. */
  statuses?: Array<'submitted' | 'under-review' | 'pending-nou' | 'approved' | 'rejected'>;
  /**
   * Narrows open applications by email confirmation. "open" (Needs Action) is confirmed only and
   * "awaiting-email" is unconfirmed only, so the two never overlap and always match the counts.
   */
  emailState?: 'confirmed' | 'unconfirmed';
  search?: string;
}

/** The single rule for which list an application belongs in. The counts and the lists both use it. */
export function matchesStatusFilter(filter: ApplicationStatusFilter, status: string, emailUnconfirmed: boolean): boolean {
  const isOpen = status === 'submitted' || status === 'under-review';
  if (filter === 'open') return isOpen && !emailUnconfirmed;
  if (filter === 'awaiting-email') return isOpen && emailUnconfirmed;
  if (filter === 'all') return true;
  return status === filter;
}

export function parseApplicationListQuery(params: URLSearchParams): ApplicationListQuery {
  const raw = params.get('status')?.trim();
  const filter = APPLICATION_STATUS_FILTERS.find((s) => s === raw);
  const statuses: ApplicationListQuery['statuses'] =
    filter === 'open' || filter === 'awaiting-email' ? ['submitted', 'under-review']
    : filter && filter !== 'all' ? [filter]
    : undefined;
  const search = params.get('q')?.trim().slice(0, 100) || undefined;
  const emailState = filter === 'open' ? 'confirmed' : filter === 'awaiting-email' ? 'unconfirmed' : undefined;
  return { paging: parsePaging(params), statuses, emailState, search };
}
