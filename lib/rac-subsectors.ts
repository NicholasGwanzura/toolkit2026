// Public "find a technician" filters: RAC sub-sector (matched against technicians.specialization)
// and service (matched against technicians.technicianSkills).

export const RAC_SUBSECTORS = [
  { value: 'domestic-refrigeration', label: 'Domestic Refrigeration', terms: ['Domestic Refrigeration'] },
  { value: 'commercial-refrigeration', label: 'Commercial Refrigeration', terms: ['Commercial Refrigeration'] },
  { value: 'industrial-refrigeration', label: 'Industrial Refrigeration', terms: ['Industrial Refrigeration'] },
  { value: 'transport-refrigeration', label: 'Transport Refrigeration', terms: ['Transport Refrigeration'] },
  { value: 'air-conditioning', label: 'Air Conditioning', terms: ['Air Conditioning', 'Split System', 'Central Air'] },
  { value: 'heat-pumps', label: 'Heat Pumps', terms: ['Heat Pump'] },
  { value: 'chillers', label: 'Chillers', terms: ['Chiller'] },
] as const;

export type RacSubSector = (typeof RAC_SUBSECTORS)[number];

export const findRacSubSector = (value: string | null | undefined): RacSubSector | undefined =>
  RAC_SUBSECTORS.find((option) => option.value === value);

/** `value` is the query parameter; `skills` are the stored technicianSkills values it matches. */
export const PUBLIC_SERVICES = [
  { value: 'installation', label: 'Installation and Assembly', skills: ['installation_assembly', 'both'] },
  { value: 'servicing', label: 'Servicing and Maintenance', skills: ['servicing', 'both'] },
] as const;

export type PublicService = (typeof PUBLIC_SERVICES)[number];

export const findPublicService = (value: string | null | undefined): PublicService | undefined =>
  PUBLIC_SERVICES.find((option) => option.value === value);
