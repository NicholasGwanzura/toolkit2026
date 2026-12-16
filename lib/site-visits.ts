// Site-visit record rules shared by the form, the API and the tests. Client-safe and pure.

export const SITE_VISIT_OUTCOMES = ['satisfactory', 'issues-found', 'failed'] as const;
export type SiteVisitOutcomeValue = (typeof SITE_VISIT_OUTCOMES)[number];

export const OUTCOME_LABELS: Record<SiteVisitOutcomeValue, string> = {
  satisfactory: 'Satisfactory',
  'issues-found': 'Issues found',
  failed: 'Failed',
};

export const MAX_SITE_VISIT_FILES = 8;

export interface SiteVisitFile {
  id: string;
  fileName: string;
  fileType: string;
  sizeBytes: number;
}

export interface SiteVisitView {
  id: string;
  visitDate: string;
  officerName: string;
  recordedBy: string;
  outcome: SiteVisitOutcomeValue;
  notes: string;
  files: SiteVisitFile[];
  createdAt: string;
}

export function toSiteVisitView(row: {
  id: string; visitDate: string; officerName: string; recordedBy: string; outcome: string; notes: string;
  files: SiteVisitFile[]; createdAt: Date;
}): SiteVisitView {
  return {
    id: row.id,
    visitDate: row.visitDate,
    officerName: row.officerName,
    recordedBy: row.recordedBy,
    outcome: row.outcome as SiteVisitOutcomeValue,
    notes: row.notes,
    files: row.files ?? [],
    createdAt: row.createdAt.toISOString(),
  };
}

export type SiteVisitFieldsCheck =
  | { ok: true; value: { visitDate: string; officerName: string; outcome: SiteVisitOutcomeValue; notes: string } }
  | { ok: false; error: string };

/** Checks the typed fields of a visit. `today` is passed in so this stays testable. */
export function validateSiteVisitFields(
  input: { visitDate: string; officerName: string; outcome: string; notes: string },
  today: Date,
): SiteVisitFieldsCheck {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(input.visitDate) ? new Date(`${input.visitDate}T00:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input.visitDate) {
    return { ok: false, error: 'Enter the date of the visit.' };
  }
  if (date.getTime() > today.getTime() + 24 * 60 * 60 * 1000) return { ok: false, error: 'The visit date cannot be in the future.' };
  const officerName = input.officerName.trim().slice(0, 120);
  if (!officerName) return { ok: false, error: 'Enter the name of the officer who visited.' };
  if (!(SITE_VISIT_OUTCOMES as readonly string[]).includes(input.outcome)) return { ok: false, error: 'Choose the outcome of the visit.' };
  const notes = input.notes.trim().slice(0, 4000);
  if (!notes) return { ok: false, error: 'Add notes on what you found at the site.' };
  return { ok: true, value: { visitDate: input.visitDate, officerName, outcome: input.outcome as SiteVisitOutcomeValue, notes } };
}
