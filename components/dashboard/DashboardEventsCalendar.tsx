'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarDays, MapPin } from 'lucide-react';
import { Panel, PanelEmpty, PanelLoading } from './DashboardCard';
import { useTrainingSessions } from '@/lib/api';
import { isApprovedStatus } from '@/lib/training-approval';
import { dayKeyOf, dayMonthLabel, monthShort, parseKey, timeOf, topicColour, topicFromTitle } from '@/components/events/session-utils';

export default function DashboardEventsCalendar() {
  const { data: sessions, error, isLoading } = useTrainingSessions();
  const [now] = useState(() => Date.now());
  const upcoming = (sessions ?? [])
    .filter((session) => isApprovedStatus(session.status) && session.status !== 'completed' && new Date(session.endDate).getTime() >= now)
    .slice(0, 4);

  return (
    <Panel id="dashboard-events" title="Upcoming Events" subtitle="Training sessions and events open to all dashboard users" action={{ href: '/events', label: 'Open Full Calendar' }}>
      {isLoading ? (
        <PanelLoading label="Loading upcoming events" className="m-4 h-16" />
      ) : error ? (
        <p role="alert" className="px-5 py-6 text-sm text-red-800 sm:px-6">Events could not be loaded. Open the full calendar to try again.</p>
      ) : upcoming.length === 0 ? (
        <PanelEmpty icon={CalendarDays}>No upcoming events are scheduled yet.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {upcoming.map((session) => {
            const startKey = dayKeyOf(session.startDate);
            const endKey = dayKeyOf(session.endDate);
            const topic = topicFromTitle(session.title);
            return (
              <li key={session.id}>
                <Link href="/events" className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-[#F7F4EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1C1917] sm:px-6">
                  <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-[#1C1917] text-white" aria-hidden="true">
                    <span className="font-mono text-[10px] leading-none text-white/70">{monthShort(startKey)}</span>
                    <span className="mt-1 font-mono text-xl font-semibold leading-none">{parseKey(startKey).d}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: topicColour(topic) }} aria-hidden="true" />
                      <span className="truncate text-sm font-semibold text-[#1C1917]">{session.title}</span>
                    </span>
                    <span className="mt-1 block font-mono text-xs text-[#57534E]">
                      {startKey !== endKey && <>{dayMonthLabel(startKey)} to {dayMonthLabel(endKey)}, </>}
                      {timeOf(session.startDate)} – {timeOf(session.endDate)}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-xs text-[#57534E]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#78716C]" aria-hidden="true" />
                      <span className="truncate">{session.venue}, {session.province}</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
