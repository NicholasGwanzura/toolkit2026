// Shared labels and guards for the type and host of a training session. Used by the API, the planner and the public calendar.
export const TRAINING_TYPES = ['course', 'practical', 'online', 'exam', 'awareness'] as const;
export type TrainingType = (typeof TRAINING_TYPES)[number];

export const TRAINING_TYPE_LABELS: Record<TrainingType, string> = {
  course: 'Classroom Course',
  practical: 'Practical Workshop',
  online: 'Online Session',
  exam: 'Certification Exam',
  awareness: 'Awareness Event',
};

export const EVENT_HOSTS = ['hevacraz', 'nou', 'partner'] as const;
export type EventHost = (typeof EVENT_HOSTS)[number];

export const EVENT_HOST_LABELS: Record<EventHost, string> = {
  hevacraz: 'HEVACRAZ',
  nou: 'NOU',
  partner: 'Partner',
};

export const DEFAULT_TRAINING_TYPE: TrainingType = 'course';
export const DEFAULT_EVENT_HOST: EventHost = 'hevacraz';

export function isTrainingType(value: unknown): value is TrainingType {
  return typeof value === 'string' && (TRAINING_TYPES as readonly string[]).includes(value);
}

export function isEventHost(value: unknown): value is EventHost {
  return typeof value === 'string' && (EVENT_HOSTS as readonly string[]).includes(value);
}
