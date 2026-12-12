// The ASHRAE facility checklist is kept on this device, separately for each signed-in person.
export interface SafetyCheckRecord {
  completed: boolean;
  date: string;
  place: string;
}

export type SafetyChecklistState = Record<string, SafetyCheckRecord>;

export const safetyChecklistKey = (userId: string) => `coolpro_ashrae_checklist:${userId}`;

export function parseSafetyChecklist(raw: string | null): SafetyChecklistState {
  if (!raw) return {};
  try {
    const stored = JSON.parse(raw) as unknown;
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {};
    return Object.fromEntries(
      Object.entries(stored as Record<string, Partial<SafetyCheckRecord> | null>).map(([id, record]) => [
        id,
        { completed: record?.completed === true, date: String(record?.date ?? ''), place: String(record?.place ?? '') },
      ]),
    );
  } catch {
    return {};
  }
}
