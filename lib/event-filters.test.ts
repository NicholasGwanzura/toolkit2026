import { describe, expect, it } from 'vitest';
import { DEFAULT_EVENT_FILTERS, eventFiltersActive, filterEvents, type EventFilters } from './event-filters';
import { keyDatesForYears } from './key-dates';

type S = { id: string; title: string; province: string; host: 'hevacraz' | 'nou' | 'partner'; trainingType: 'course' | 'practical' | 'online' | 'exam' | 'awareness' };
const sessions: S[] = [
  { id: 'a', title: 'Hydrocarbon Safety', province: 'Harare', host: 'hevacraz', trainingType: 'practical' },
  { id: 'b', title: 'Phase-Down Briefing', province: 'Harare', host: 'nou', trainingType: 'awareness' },
  { id: 'c', title: 'Heat Pump Course', province: 'Bulawayo', host: 'partner', trainingType: 'course' },
];
const keyDates = keyDatesForYears([2026]);
const topicOf = (s: S) => s.title.split(' ')[0];
const run = (patch: Partial<EventFilters>) => filterEvents(sessions, keyDates, { ...DEFAULT_EVENT_FILTERS, ...patch }, topicOf);
const ids = (r: { sessions: S[] }) => r.sessions.map((s) => s.id);

describe('keyDatesForYears', () => {
  it('lists the six international days in date order', () => {
    expect(keyDates).toHaveLength(6);
    expect(keyDates[0]).toMatchObject({ key: '2026-04-22', name: 'Earth Day' });
    expect(keyDates.map((k) => k.key)).toEqual([...keyDates.map((k) => k.key)].sort());
  });
});

describe('filterEvents', () => {
  it('shows sessions and key dates by default', () => {
    const r = run({});
    expect(ids(r)).toEqual(['a', 'b', 'c']);
    expect(r.keyDates).toHaveLength(6);
  });

  it('Training shows sessions only', () => {
    const r = run({ show: 'training' });
    expect(ids(r)).toEqual(['a', 'b', 'c']);
    expect(r.keyDates).toEqual([]);
  });

  it('Key Dates shows no sessions', () => {
    const r = run({ show: 'key-dates', province: 'Harare' });
    expect(r.sessions).toEqual([]);
    expect(r.keyDates).toHaveLength(6);
  });

  it('HEVACRAZ and NOU filter by host and hide key dates', () => {
    expect(ids(run({ show: 'hevacraz' }))).toEqual(['a']);
    expect(ids(run({ show: 'nou' }))).toEqual(['b']);
    expect(run({ show: 'nou' }).keyDates).toEqual([]);
  });

  it('combines the switch with province, topic and type', () => {
    expect(ids(run({ province: 'Harare' }))).toEqual(['a', 'b']);
    expect(ids(run({ topic: 'Heat' }))).toEqual(['c']);
    expect(ids(run({ type: 'awareness' }))).toEqual(['b']);
    expect(ids(run({ show: 'nou', type: 'practical' }))).toEqual([]);
    expect(ids(run({ show: 'training', province: 'Harare', type: 'practical' }))).toEqual(['a']);
  });

  it('hides key dates while a session filter is set on All', () => {
    expect(run({ province: 'Harare' }).keyDates).toEqual([]);
    expect(run({ type: 'course' }).keyDates).toEqual([]);
  });
});

describe('eventFiltersActive', () => {
  it('is false for the defaults and true when anything is set', () => {
    expect(eventFiltersActive(DEFAULT_EVENT_FILTERS)).toBe(false);
    expect(eventFiltersActive({ ...DEFAULT_EVENT_FILTERS, show: 'nou' })).toBe(true);
    expect(eventFiltersActive({ ...DEFAULT_EVENT_FILTERS, type: 'exam' })).toBe(true);
  });
});
