import type { TrainingSession } from '@/types/index';
import type { KeyDateOccurrence } from '@/lib/key-dates';

export const SHOW_MODES = ['all', 'training', 'key-dates', 'hevacraz', 'nou'] as const;
export type ShowMode = (typeof SHOW_MODES)[number];

export const SHOW_LABELS: Record<ShowMode, string> = {
  all: 'All',
  training: 'Training',
  'key-dates': 'Key Dates',
  hevacraz: 'HEVACRAZ Events',
  nou: 'NOU Events',
};

export interface EventFilters {
  show: ShowMode;
  /** 'all' or a province name */
  province: string;
  /** 'all' or a topic label */
  topic: string;
  /** 'all' or a training type id */
  type: string;
}

export const DEFAULT_EVENT_FILTERS: EventFilters = { show: 'all', province: 'all', topic: 'all', type: 'all' };

export function eventFiltersActive(f: EventFilters): boolean {
  return f.show !== 'all' || f.province !== 'all' || f.topic !== 'all' || f.type !== 'all';
}

/**
 * Applies the Show switch and the session filters. Key dates have no province, topic or type, so they are hidden
 * while one of those filters is set, unless the Key Dates view was chosen on purpose.
 */
export function filterEvents<S extends Pick<TrainingSession, 'province' | 'host' | 'trainingType' | 'title'>>(
  sessions: S[],
  keyDates: KeyDateOccurrence[],
  filters: EventFilters,
  topicOf: (session: S) => string,
): { sessions: S[]; keyDates: KeyDateOccurrence[] } {
  const { show, province, topic, type } = filters;
  const showSessions = show !== 'key-dates';
  const visibleSessions = showSessions
    ? sessions.filter(
        (s) =>
          (show !== 'hevacraz' || s.host === 'hevacraz') &&
          (show !== 'nou' || s.host === 'nou') &&
          (province === 'all' || s.province === province) &&
          (topic === 'all' || topicOf(s) === topic) &&
          (type === 'all' || s.trainingType === type),
      )
    : [];
  const sessionFilterSet = province !== 'all' || topic !== 'all' || type !== 'all';
  const showKeyDates = show === 'key-dates' || (show === 'all' && !sessionFilterSet);
  return { sessions: visibleSessions, keyDates: showKeyDates ? keyDates : [] };
}
