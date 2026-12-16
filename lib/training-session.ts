import { isEventHost, isTrainingType, type EventHost, type TrainingType } from '@/lib/event-types';

// Shared validation for training sessions, used by both the create and update routes.
export const TRAINING_LIMITS = {
  title: 200,
  summary: 2000,
  venue: 200,
  province: 100,
  maxSeats: 100_000,
} as const;

export interface TrainingSessionValues {
  title: string;
  summary: string;
  venue: string;
  province: string;
  startDate: Date;
  endDate: Date;
  seats: number;
  trainingType: TrainingType;
  /** Only org_admin may set this; when omitted the stored value is kept (or HEVACRAZ on create). */
  host?: EventHost;
}

export interface TrainingSessionInput extends Omit<TrainingSessionValues, 'trainingType' | 'host'> {
  trainingType?: unknown;
  host?: unknown;
}

export type TrainingSessionValidation =
  | { ok: true; value: TrainingSessionValues }
  | { ok: false; error: string };

export function validateTrainingSession(input: TrainingSessionInput): TrainingSessionValidation {
  const text = (value: string) => (typeof value === 'string' ? value.trim() : '');
  const title = text(input.title);
  const summary = text(input.summary);
  const venue = text(input.venue);
  const province = text(input.province);

  if (!isTrainingType(input.trainingType)) return { ok: false, error: 'Choose a type of training.' };
  if (input.host !== undefined && !isEventHost(input.host)) return { ok: false, error: 'Host must be HEVACRAZ, NOU or Partner.' };

  if (!title) return { ok: false, error: 'Title is required.' };
  if (!summary) return { ok: false, error: 'Summary is required.' };
  if (!venue) return { ok: false, error: 'Venue is required.' };
  if (!province) return { ok: false, error: 'Province is required.' };

  if (title.length > TRAINING_LIMITS.title) return { ok: false, error: `Title must be ${TRAINING_LIMITS.title} characters or fewer.` };
  if (summary.length > TRAINING_LIMITS.summary) return { ok: false, error: `Summary must be ${TRAINING_LIMITS.summary} characters or fewer.` };
  if (venue.length > TRAINING_LIMITS.venue) return { ok: false, error: `Venue must be ${TRAINING_LIMITS.venue} characters or fewer.` };
  if (province.length > TRAINING_LIMITS.province) return { ok: false, error: `Province must be ${TRAINING_LIMITS.province} characters or fewer.` };

  if (!Number.isInteger(input.seats) || input.seats <= 0 || input.seats > TRAINING_LIMITS.maxSeats) {
    return { ok: false, error: 'Seats must be a whole number above zero.' };
  }

  if (Number.isNaN(input.startDate.getTime())) return { ok: false, error: 'Start date is not valid.' };
  if (Number.isNaN(input.endDate.getTime())) return { ok: false, error: 'End date is not valid.' };
  if (input.endDate.getTime() <= input.startDate.getTime()) {
    return { ok: false, error: 'End date must be after the start date.' };
  }

  return {
    ok: true,
    value: { title, summary, venue, province, startDate: input.startDate, endDate: input.endDate, seats: input.seats, trainingType: input.trainingType, host: input.host },
  };
}
