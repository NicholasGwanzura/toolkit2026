// Registry list filters, read defensively from a URL and built from UI state. Pure, so testable.

export const TECHNICIAN_STATUSES = ['active', 'inactive', 'suspended', 'pending'] as const;
export const EMPLOYMENT_STATUSES = ['employed', 'self-employed', 'unemployed'] as const;
export const CERTIFICATION_STATUSES = ['valid', 'expired', 'pending'] as const;
export const MEMBERSHIP_FILTERS = ['active', 'expired', 'suspended', 'revoked', 'none'] as const;

export interface TechnicianFilters {
  /** Broad search over name, registration number, location, employer and (admins only) contact details. */
  search?: string;
  province?: string;
  district?: string;
  specialization?: string;
  /** Stored skills value, not the label. */
  skills?: string;
  status?: (typeof TECHNICIAN_STATUSES)[number];
  employment?: (typeof EMPLOYMENT_STATUSES)[number];
  certification?: (typeof CERTIFICATION_STATUSES)[number];
  membershipStatus?: (typeof MEMBERSHIP_FILTERS)[number];
}

const text = (params: URLSearchParams, key: string, max = 100): string | undefined => {
  const value = params.get(key)?.trim().slice(0, max);
  return value || undefined;
};

const oneOf = <T extends string>(list: readonly T[], value: string | undefined): T | undefined =>
  list.find((item) => item === value);

export function parseTechnicianFilters(params: URLSearchParams): TechnicianFilters {
  return {
    search: text(params, 'search'),
    province: text(params, 'province'),
    district: text(params, 'district'),
    specialization: text(params, 'specialization'),
    skills: text(params, 'skills'),
    status: oneOf(TECHNICIAN_STATUSES, text(params, 'status')),
    employment: oneOf(EMPLOYMENT_STATUSES, text(params, 'employment')),
    certification: oneOf(CERTIFICATION_STATUSES, text(params, 'certification')),
    membershipStatus: oneOf(MEMBERSHIP_FILTERS, text(params, 'membershipStatus')),
  };
}

/** Builds the query string for the technicians API, leaving out empty values. */
export function technicianQueryString(
  filters: Record<string, string | number | undefined | null>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null) continue;
    const trimmed = String(value).trim();
    if (trimmed) params.set(key, trimmed);
  }
  return params.toString();
}
