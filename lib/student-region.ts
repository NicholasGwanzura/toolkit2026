// A student's region is their province. The institution name is not a region: it was once saved as
// one, which hid those students from region filters and reports.

export const REGION_NOT_SPECIFIED = 'Not specified';

export function studentRegion(surveyData: unknown): string {
  const province = (surveyData as { province?: unknown } | null | undefined)?.province;
  return typeof province === 'string' && province.trim() ? province.trim() : REGION_NOT_SPECIFIED;
}
