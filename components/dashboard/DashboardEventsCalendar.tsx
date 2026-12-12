'use client';

import { CalendarDays, MapPin } from 'lucide-react';
import { Panel, PanelEmpty, PanelLoading } from './DashboardCard';
import { useTrainingSessions } from '@/lib/api';

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-ZW', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('en-ZW', { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

export default function DashboardEventsCalendar() {
  const { data: sessions, error, isLoading } = useTrainingSessions();
  const now = Date.now();
  const upcoming = (sessions ?? [])
    .filter((session) => session.status !== 'completed' && new Date(session.endDate).getTime() >= now)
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
          {upcoming.map((session) => (
            <li key={session.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#1C1917]">{session.title}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#57534E]">{session.summary}</p>
              </div>
              <div className="shrink-0 space-y-1 text-xs text-[#44403C] sm:text-right">
                <p>{formatDate(session.startDate)}{new Date(session.startDate).toDateString() !== new Date(session.endDate).toDateString() ? ` – ${formatDate(session.endDate)}` : ''}</p>
                <p>{formatTime(session.startDate)} – {formatTime(session.endDate)}</p>
                <p className="inline-flex items-center gap-1 sm:justify-end"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />{session.venue}, {session.province}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
