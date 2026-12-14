import type { TrainingSession } from '@/types/index';

/** All session times are shown in Zimbabwe time (CAT, no daylight saving) so the day never shifts with the viewer's device. */
export const SESSION_TZ = 'Africa/Harare';

const DAY_KEY = new Intl.DateTimeFormat('en-CA', { timeZone: SESSION_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const TIME = new Intl.DateTimeFormat('en-GB', { timeZone: SESSION_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** YYYY-MM-DD of an instant, in Harare. */
export function dayKeyOf(value: Date | string | number): string {
  return DAY_KEY.format(new Date(value));
}

/** HH:mm of an instant, in Harare. */
export function timeOf(value: Date | string | number): string {
  return TIME.format(new Date(value));
}

export function parseKey(key: string): { y: number; m: number; d: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m: m - 1, d };
}

export function keyFromUtc(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function addDays(key: string, days: number): string {
  const { y, m, d } = parseKey(key);
  return keyFromUtc(new Date(Date.UTC(y, m, d + days)));
}

const LABEL = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts });
const WEEKDAY_SHORT = LABEL({ weekday: 'short' });
const MONTH_SHORT = LABEL({ month: 'short' });
const WEEKDAY_LONG = LABEL({ weekday: 'long' });
const MONTH_LONG = LABEL({ month: 'long' });

function utcOf(key: string) {
  const { y, m, d } = parseKey(key);
  return new Date(Date.UTC(y, m, d));
}

/** "Tue 23 Dec" */
export function shortDayLabel(key: string): string {
  const { d } = parseKey(key);
  const date = utcOf(key);
  return `${WEEKDAY_SHORT.format(date)} ${d} ${MONTH_SHORT.format(date)}`;
}

/** "13 Dec" */
export function dayMonthLabel(key: string): string {
  return `${parseKey(key).d} ${MONTH_SHORT.format(utcOf(key))}`;
}

/** "Tuesday 23 December" */
export function longDayLabel(key: string): string {
  const date = utcOf(key);
  return `${WEEKDAY_LONG.format(date)} ${parseKey(key).d} ${MONTH_LONG.format(date)}`;
}

export function monthLabel(y: number, m: number): string {
  return `${MONTH_LONG.format(new Date(Date.UTC(y, m, 1)))} ${y}`;
}

export function monthShort(key: string): string {
  return MONTH_SHORT.format(utcOf(key));
}

/** Date range for a session: "Tuesday 23 December 2026" or "23 Dec to 24 Dec 2026". */
export function sessionDateRange(session: TrainingSession): string {
  const a = dayKeyOf(session.startDate);
  const b = dayKeyOf(session.endDate);
  const year = parseKey(b).y;
  if (a === b) return `${longDayLabel(a)} ${year}`;
  return `${dayMonthLabel(a)} to ${dayMonthLabel(b)} ${year}`;
}

export function sessionTimeRange(session: TrainingSession): string {
  return `${timeOf(session.startDate)} to ${timeOf(session.endDate)} CAT`;
}

export function topicFromTitle(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('co2') || t.includes('r-744')) return 'R-744 / CO2';
  if (t.includes('hydrocarbon') || t.includes('r-290') || t.includes('r-600')) return 'Hydrocarbons';
  if (t.includes('ammonia') || t.includes('r-717')) return 'Ammonia';
  if (t.includes('heat pump')) return 'Heat Pump';
  if (t.includes('cold room')) return 'Cold Chain';
  if (t.includes('recovery') || t.includes('reclaim')) return 'Recovery';
  if (t.includes('low gwp')) return 'Low-GWP';
  if (t.includes('coc')) return 'CoC Issuance';
  if (t.includes('student') || t.includes('apprentice')) return 'Student Track';
  return 'General';
}

const TOPIC_COLOURS: Record<string, string> = {
  Hydrocarbons: '#B45309',
  Ammonia: '#1C1917',
  'R-744 / CO2': '#5A7D5A',
  'Heat Pump': '#5A7D5A',
  'Low-GWP': '#5A7D5A',
  'Cold Chain': '#78716C',
  Recovery: '#78716C',
};

/** Palette colour for a topic: olive, amber, ink or stone. */
export function topicColour(topic: string): string {
  return TOPIC_COLOURS[topic] ?? '#78716C';
}

/** Every Harare calendar day a session touches. */
export function sessionDayKeys(session: TrainingSession): string[] {
  const first = dayKeyOf(session.startDate);
  const last = dayKeyOf(session.endDate);
  const keys: string[] = [];
  for (let k = first, guard = 0; k <= last && guard < 62; k = addDays(k, 1), guard++) keys.push(k);
  return keys.length ? keys : [first];
}

/** Time label for a session on a given calendar day: "All Day" for a full-day session, "Cont." on later days of a multi-day session, otherwise HH:mm. */
export function dayTimeLabel(session: Pick<TrainingSession, 'startDate' | 'endDate'>, dayKey: string): string {
  if (dayKeyOf(session.startDate) !== dayKey) return 'Cont.';
  const start = timeOf(session.startDate);
  const end = timeOf(session.endDate);
  if (start === '00:00' && (end === '23:59' || end === '00:00')) return 'All Day';
  return start;
}
