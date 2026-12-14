'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { CalendarRange, ChevronLeft, ChevronRight, List, MapPin, X } from 'lucide-react';
import { useTrainingSessions } from '@/lib/api';
import type { TrainingSession } from '@/types/index';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList, type DetailItem } from '@/components/ui/DetailList';
import { controlClass } from '@/components/ui/field-styles';
import { cn } from '@/lib/utils';
import {
  addDays,
  dayKeyOf,
  dayMonthLabel,
  keyFromUtc,
  longDayLabel,
  monthLabel,
  parseKey,
  sessionDateRange,
  sessionDayKeys,
  sessionTimeRange,
  shortDayLabel,
  dayTimeLabel,
  topicColour,
  topicFromTitle,
} from './session-utils';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_CHIPS = 2;
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917] focus-visible:ring-offset-1';
const PILL_SELECT = controlClass('select', { size: 'sm', className: '!w-auto !rounded-full' });

type View = 'month' | 'agenda';

interface Cell {
  key: string;
  inMonth: boolean;
  weekend: boolean;
}

/** Monday-first grid of whole weeks covering the month. Pure date-key arithmetic, so it never depends on the device timezone. */
function buildGrid(y: number, m: number): Cell[] {
  const first = new Date(Date.UTC(y, m, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const weeks = Math.ceil((lead + daysInMonth) / 7);
  const start = addDays(keyFromUtc(first), -lead);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const key = addDays(start, i);
    const p = parseKey(key);
    return { key, inMonth: p.y === y && p.m === m, weekend: i % 7 >= 5 };
  });
}

interface TrainingCalendarProps {
  /** Where the seat CTA should point. Pass null to hide the CTA (e.g. inside the app shell). */
  reserveHref?: string | null;
}

export default function TrainingCalendar({ reserveHref = '/contact' }: TrainingCalendarProps) {
  const [referenceTime] = useState(() => Date.now());
  const today = dayKeyOf(referenceTime);
  const [view, setView] = useState<View>('month');
  const [month, setMonth] = useState(() => {
    const p = parseKey(dayKeyOf(Date.now()));
    return { y: p.y, m: p.m };
  });
  const [selected, setSelected] = useState<string>(today);
  const [cursor, setCursor] = useState<string>(today);
  const [provinceFilter, setProvinceFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const moveFocus = useRef(false);

  const { data } = useTrainingSessions();
  const allSessions = useMemo(
    () => [...(data ?? [])].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()),
    [data],
  );

  const provinces = useMemo(() => Array.from(new Set(allSessions.map((s) => s.province))).sort(), [allSessions]);
  const topics = useMemo(() => Array.from(new Set(allSessions.map((s) => topicFromTitle(s.title)))).sort(), [allSessions]);

  const filtered = useMemo(
    () =>
      allSessions.filter(
        (s) => (provinceFilter === 'all' || s.province === provinceFilter) && (topicFilter === 'all' || topicFromTitle(s.title) === topicFilter),
      ),
    [allSessions, provinceFilter, topicFilter],
  );
  const filtersActive = provinceFilter !== 'all' || topicFilter !== 'all';
  const clearFilters = () => {
    setProvinceFilter('all');
    setTopicFilter('all');
  };

  const byDay = useMemo(() => {
    const map = new Map<string, TrainingSession[]>();
    for (const s of filtered) {
      for (const k of sessionDayKeys(s)) {
        const arr = map.get(k) ?? [];
        arr.push(s);
        map.set(k, arr);
      }
    }
    return map;
  }, [filtered]);

  const upcoming = useMemo(() => filtered.filter((s) => new Date(s.endDate).getTime() >= referenceTime), [filtered, referenceTime]);

  const grid = useMemo(() => buildGrid(month.y, month.m), [month]);
  const monthCount = useMemo(
    () => filtered.filter((s) => sessionDayKeys(s).some((k) => { const p = parseKey(k); return p.y === month.y && p.m === month.m; })).length,
    [filtered, month],
  );
  const activeKey = grid.some((c) => c.key === cursor) ? cursor : grid.find((c) => c.inMonth)!.key;

  const agendaGroups = useMemo(() => {
    const map = new Map<string, TrainingSession[]>();
    for (const s of upcoming) {
      const k = dayKeyOf(s.startDate) < today ? today : dayKeyOf(s.startDate);
      const arr = map.get(k) ?? [];
      arr.push(s);
      map.set(k, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [upcoming, today]);

  const openSession = allSessions.find((s) => s.id === openId) ?? null;

  const goTo = useCallback((key: string, focus = false) => {
    const p = parseKey(key);
    setMonth({ y: p.y, m: p.m });
    setSelected(key);
    setCursor(key);
    moveFocus.current = focus;
  }, []);

  const shiftMonth = (delta: number) => setMonth(({ y, m }) => {
    const d = new Date(Date.UTC(y, m + delta, 1));
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    document.getElementById(`cal-day-${cursor}`)?.focus();
  }, [cursor, month]);

  const onCellKey = (e: KeyboardEvent<HTMLDivElement>, key: string) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in step) {
      e.preventDefault();
      const next = addDays(key, step[e.key]);
      const p = parseKey(next);
      setMonth({ y: p.y, m: p.m });
      setCursor(next);
      moveFocus.current = true;
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const idx = grid.findIndex((c) => c.key === key);
      const next = grid[e.key === 'Home' ? idx - (idx % 7) : idx - (idx % 7) + 6].key;
      setCursor(next);
      moveFocus.current = true;
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (e.target !== e.currentTarget) return;
      e.preventDefault();
      setSelected(key);
    }
  };

  const nextAfterSelected = useMemo(() => {
    const keys = Array.from(byDay.keys()).filter((k) => k > selected).sort();
    return keys.length ? { key: keys[0], session: byDay.get(keys[0])![0] } : null;
  }, [byDay, selected]);

  const selectedSessions = byDay.get(selected) ?? [];
  const count = view === 'month' ? monthCount : upcoming.length;

  return (
    <div className="space-y-4 pb-16">
      {/* Header row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 className="mr-auto min-w-[10rem] text-xl font-bold text-[#1C1917] sm:text-2xl">
          {view === 'month' ? monthLabel(month.y, month.m) : 'Upcoming Sessions'}
        </h2>

        {view === 'month' && (
          <div role="group" aria-label="Change month" className="inline-flex items-center gap-1 rounded-full border border-[#E5E0DB] bg-white p-1">
            <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous Month" className={cn('flex h-9 w-9 items-center justify-center rounded-full text-[#57534E] hover:bg-[#FAFAF9]', FOCUS)}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => goTo(today)} className={cn('h-9 rounded-full px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]', FOCUS)}>
              Today
            </button>
            <button type="button" onClick={() => shiftMonth(1)} aria-label="Next Month" className={cn('flex h-9 w-9 items-center justify-center rounded-full text-[#57534E] hover:bg-[#FAFAF9]', FOCUS)}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div role="group" aria-label="Calendar View" className="inline-flex items-center gap-1 rounded-full border border-[#E5E0DB] bg-white p-1">
          {([['month', 'Month', CalendarRange], ['agenda', 'Agenda', List]] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors',
                FOCUS,
                view === id ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:bg-[#FAFAF9]',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select value={provinceFilter} onChange={(e) => setProvinceFilter(e.target.value)} className={PILL_SELECT} aria-label="Province">
          <option value="all">All Provinces</option>
          {provinces.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} className={PILL_SELECT} aria-label="Topic">
          <option value="all">All Topics</option>
          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        {filtersActive && (
          <button type="button" onClick={clearFilters} className={cn('inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold text-[#B45309] hover:bg-[#FAFAF9]', FOCUS)}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Filters
          </button>
        )}
        <p className="ml-auto text-sm text-[#57534E]" aria-live="polite">
          <span className="font-mono text-[13px] text-[#1C1917]">{count}</span> {count === 1 ? 'Session' : 'Sessions'}
          {view === 'month' ? ' This Month' : ''}
        </p>
      </div>

      {view === 'month' ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="overflow-hidden rounded-lg border border-[#E5E0DB] bg-white">
            <div role="grid" aria-label={`Training sessions, ${monthLabel(month.y, month.m)}`}>
              <div role="row" className="grid grid-cols-7 border-b border-[#E5E0DB] bg-white">
                {WEEKDAYS.map((d) => (
                  <div key={d} role="columnheader" className="py-2 text-center text-xs font-medium text-[#78716C]">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-px bg-[#E5E0DB]">
                {Array.from({ length: grid.length / 7 }, (_, w) => (
                  <div key={w} role="row" className="contents">
                    {grid.slice(w * 7, w * 7 + 7).map((cell) => {
                      const sessions = byDay.get(cell.key) ?? [];
                      const p = parseKey(cell.key);
                      const isToday = cell.key === today;
                      const isSelected = cell.key === selected;
                      const label = `${longDayLabel(cell.key)}, ${sessions.length === 0 ? 'no sessions' : `${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`}`;
                      return (
                        <div
                          key={cell.key}
                          id={`cal-day-${cell.key}`}
                          role="gridcell"
                          tabIndex={cell.key === activeKey ? 0 : -1}
                          aria-label={label}
                          aria-selected={isSelected}
                          onClick={() => { setSelected(cell.key); setCursor(cell.key); }}
                          onKeyDown={(e) => onCellKey(e, cell.key)}
                          className={cn(
                            'relative h-[3.75rem] cursor-pointer overflow-hidden p-1 text-left transition-colors hover:bg-[#F5F5F4] sm:h-[7.25rem] sm:p-1.5',
                            cell.weekend ? 'bg-[#FAFAF9]' : 'bg-white',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1C1917]',
                            isSelected && 'ring-2 ring-inset ring-[#1C1917]',
                          )}
                        >
                          <div className={cn(!cell.inMonth && 'opacity-40')}>
                            <span
                              className={cn(
                                'flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs sm:h-7 sm:w-7 sm:text-[13px]',
                                isToday ? 'bg-[#1C1917] text-white' : cell.inMonth ? 'text-[#1C1917]' : 'text-[#78716C]',
                              )}
                            >
                              {p.d}
                            </span>
                            <div className="mt-1 hidden space-y-0.5 sm:block">
                              {sessions.slice(0, MAX_CHIPS).map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  tabIndex={-1}
                                  onClick={(e) => { e.stopPropagation(); setSelected(cell.key); setCursor(cell.key); setOpenId(s.id); }}
                                  title={s.title}
                                  style={{ borderLeftColor: topicColour(topicFromTitle(s.title)) }}
                                  className="flex w-full items-center gap-1 truncate rounded-sm border-l-[3px] bg-white py-0.5 pl-1 pr-1 text-left text-[11px] leading-4 text-[#1C1917] shadow-[inset_0_0_0_1px_#E5E0DB] hover:bg-[#FAFAF9]"
                                >
                                  <span className="font-mono text-[10px] text-[#57534E]">{dayTimeLabel(s, cell.key)}</span>
                                  <span className="truncate">{s.title}</span>
                                </button>
                              ))}
                              {sessions.length > MAX_CHIPS && (
                                <span className="block pl-1 text-[11px] font-medium text-[#57534E]">+{sessions.length - MAX_CHIPS} more</span>
                              )}
                            </div>
                            {sessions.length > 0 && (
                              <div className="mt-1 flex gap-0.5 sm:hidden" aria-hidden="true">
                                {sessions.slice(0, 3).map((s) => (
                                  <span key={s.id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: topicColour(topicFromTitle(s.title)) }} />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Selected day */}
          <aside aria-label="Selected day" className="rounded-lg border border-[#E5E0DB] bg-white">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#E5E0DB] px-4 py-3">
              <h3 className="font-mono text-sm font-semibold text-[#1C1917]">{shortDayLabel(selected)}</h3>
              <span className="font-mono text-xs text-[#78716C]">{selectedSessions.length} {selectedSessions.length === 1 ? 'session' : 'sessions'}</span>
            </div>
            {selectedSessions.length > 0 ? (
              <ul className="divide-y divide-[#E5E0DB]">
                {selectedSessions.map((s) => (
                  <li key={s.id}><SessionRow session={s} dayKey={selected} onOpen={() => setOpenId(s.id)} /></li>
                ))}
              </ul>
            ) : (
              <EmptyDay
                message={`No sessions on ${dayMonthLabel(selected)}`}
                next={nextAfterSelected}
                onJump={(k) => goTo(k)}
                filtersActive={filtersActive}
                onClear={clearFilters}
              />
            )}
          </aside>
        </div>
      ) : (
        <div className="rounded-lg border border-[#E5E0DB] bg-white">
          {agendaGroups.length === 0 ? (
            <EmptyDay message="No upcoming sessions" next={null} onJump={() => {}} filtersActive={filtersActive} onClear={clearFilters} />
          ) : (
            agendaGroups.map(([key, items]) => (
              <section key={key} aria-label={longDayLabel(key)} className="border-b border-[#E5E0DB] last:border-b-0">
                <h3 className="bg-[#FAFAF9] px-4 py-2 font-mono text-sm font-semibold text-[#1C1917]">
                  {shortDayLabel(key)}{key === today && <span className="ml-2 text-xs font-medium text-[#5A7D5A]">Today</span>}
                </h3>
                <ul className="divide-y divide-[#E5E0DB]">
                  {items.map((s) => (
                    <li key={s.id}><SessionRow session={s} dayKey={key} onOpen={() => setOpenId(s.id)} wide /></li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      )}

      <SessionDrawer session={openSession} onClose={() => setOpenId(null)} reserveHref={reserveHref} />
    </div>
  );
}

function TopicTag({ topic }: { topic: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: topicColour(topic) }} aria-hidden="true" />
      {topic}
    </span>
  );
}

function SessionRow({ session, dayKey, onOpen, wide = false }: { session: TrainingSession; dayKey: string; onOpen: () => void; wide?: boolean }) {
  const topic = topicFromTitle(session.title);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn('flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAFAF9]', FOCUS)}
    >
      <span className="w-12 shrink-0 pt-0.5 font-mono text-[13px] text-[#1C1917]">{dayTimeLabel(session, dayKey)}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#1C1917]">{session.title}</span>
        <span className={cn('mt-1 flex flex-wrap items-center gap-x-3 gap-y-1', wide ? '' : 'text-xs')}>
          <span className="inline-flex items-center gap-1 text-xs text-[#57534E]">
            <MapPin className="h-3 w-3 shrink-0 text-[#78716C]" aria-hidden="true" />
            {session.venue}, {session.province}
          </span>
          <TopicTag topic={topic} />
        </span>
      </span>
    </button>
  );
}

function EmptyDay({
  message,
  next,
  onJump,
  filtersActive,
  onClear,
}: {
  message: string;
  next: { key: string; session: TrainingSession } | null;
  onJump: (key: string) => void;
  filtersActive: boolean;
  onClear: () => void;
}) {
  return (
    <div className="space-y-3 px-4 py-5">
      <p className="text-sm font-medium text-[#1C1917]">{message}</p>
      {next && (
        <button
          type="button"
          onClick={() => onJump(next.key)}
          className={cn('block text-left text-sm text-[#57534E] underline-offset-2 hover:underline', FOCUS)}
        >
          Next session: <span className="font-mono text-[13px] text-[#1C1917]">{dayMonthLabel(next.key)}</span>, {next.session.title}
        </button>
      )}
      {filtersActive && (
        <button type="button" onClick={onClear} className={cn('inline-flex h-9 items-center rounded-full border border-[#D6D3D1] px-4 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]', FOCUS)}>
          Clear Filters
        </button>
      )}
    </div>
  );
}

function SessionDrawer({ session, onClose, reserveHref }: { session: TrainingSession | null; onClose: () => void; reserveHref?: string | null }) {
  if (!session) return null;
  const s = session;

  const isFull = s.seatsRemaining === 0;
  const topic = topicFromTitle(s.title);
  const items: DetailItem[] = [
    { label: 'Date', value: sessionDateRange(s), mono: true },
    { label: 'Time', value: sessionTimeRange(s), mono: true },
    { label: 'Venue', value: s.venue },
    { label: 'Province', value: s.province },
    {
      label: 'Trainer',
      value: s.trainerEmail ? <a className="underline underline-offset-2" href={`mailto:${s.trainerEmail}`}>{s.trainerName}</a> : s.trainerName,
    },
    { label: 'Fee', value: s.feeUsd === 0 ? 'Free' : `$${s.feeUsd}`, mono: true },
    { label: 'Capacity', value: `${s.seats} seats`, mono: true },
    { label: 'Seats Left', value: isFull ? 'Waitlist only' : String(s.seatsRemaining), mono: true },
  ];
  const mailto = reserveHref?.startsWith('mailto:');
  const href = reserveHref
    ? mailto
      ? `${reserveHref}?subject=${encodeURIComponent(`${isFull ? 'Waitlist' : 'Reserve a seat'}: ${s.title}, ${sessionDateRange(s)}`)}`
      : reserveHref
    : null;

  return (
    <Drawer
      open
      onClose={onClose}
      title={s.title}
      size="md"
      description={<TopicTag topic={topic} />}
      footer={
        href ? (
          <Link
            href={href}
            className={cn('inline-flex h-11 w-full items-center justify-center rounded-full px-5 text-sm font-semibold text-white', FOCUS, isFull ? 'bg-[#57534E]' : 'bg-[#B45309] hover:bg-[#9A4608]')}
          >
            {isFull ? 'Ask About the Waitlist' : mailto ? 'Email Us to Reserve' : 'Contact Us to Reserve'}
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-6">
        <DetailList items={items} columns={2} />
        <div>
          <h3 className="text-xs font-medium text-[#78716C]">Description</h3>
          <p className="mt-1 text-sm leading-6 text-[#57534E]">{s.summary}</p>
        </div>
      </div>
    </Drawer>
  );
}

