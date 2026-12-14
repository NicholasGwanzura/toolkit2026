'use client';

import Link from 'next/link';
import type { AdminActionItem, AuditLogPage } from '@/lib/api';
import { Meta } from '@/components/ui/DetailList';
import { FOCUS_RING, Panel, PanelEmpty, PanelLoading, TextLink } from './DashboardCard';

/** Queues that are safety or compliance matters: their count is the only amber on the table. */
const URGENT_KEYS = new Set(['openAccidents', 'supplierCompliance']);

/**
 * Everything waiting on an administrator, as a table sorted by urgency (the API already orders it).
 * Email delivery problems are not here: they are a system health figure, shown separately.
 */
export function ReviewQueuePanel({ items, total, loading, failed }: { items?: AdminActionItem[]; total?: number; loading: boolean; failed: boolean }) {
  if (failed) return null; // the page-level banner already says it could not load
  if (loading || !items) return <PanelLoading label="Loading items that need review" className="h-40" />;
  if (items.length === 0) return null; // nothing pending: no panel at all
  return (
    <Panel
      id="review-queue"
      title="Needs Review"
      subtitle={`${total ?? 0} waiting across ${items.length} ${items.length === 1 ? 'queue' : 'queues'}, most urgent first. Not affected by the period or region.`}
    >
      {(
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-xs font-semibold text-[#57534E]">
            <tr>
              <th scope="col" className="px-5 py-2 sm:px-6">Item</th>
              <th scope="col" className="px-3 py-2 text-right">Waiting</th>
              <th scope="col" className="px-5 py-2 text-right sm:px-6"><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E0DB]">
            {items.map((item) => (
              <tr key={item.key}>
                <td className="px-5 py-2.5 sm:px-6">
                  <span className="font-medium text-[#1C1917]">{item.label}</span>
                  {item.hint && <span className="block text-xs text-[#78716C]">{item.hint}</span>}
                </td>
                <td className={`px-3 py-2.5 text-right font-mono text-base font-semibold tabular-nums ${URGENT_KEYS.has(item.key) ? 'text-[#B45309]' : 'text-[#1C1917]'}`}>{item.count}</td>
                <td className="px-5 py-1 text-right sm:px-6">
                  <Link href={item.href} aria-label={`Review: ${item.label}`} className={`inline-flex min-h-11 items-center rounded px-2 text-sm font-semibold text-[#2F4A2F] hover:underline ${FOCUS_RING}`}>
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

/** Email delivery, kept apart from the review queue: a health signal, not a task. */
export function SystemHealthPanel({ problems, loading }: { problems?: number; loading: boolean }) {
  return (
    <Panel id="system-health" title="System Health">
      {loading || problems === undefined ? (
        <PanelLoading label="Loading system health" className="m-4 h-12" />
      ) : (
        <div className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#1C1917]">Email delivery</p>
            <p className="text-xs text-[#78716C]">
              {problems === 0 ? 'No bounced, failed or spam-flagged messages.' : `${problems.toLocaleString()} bounced, failed or spam-flagged ${problems === 1 ? 'message' : 'messages'} in the log.`}
            </p>
          </div>
          <TextLink href="/admin/email-log" className="shrink-0">Email Log</TextLink>
        </div>
      )}
    </Panel>
  );
}

const words = (value: string) => value.replaceAll('_', ' ').replaceAll('-', ' ');

function ago(iso: string, now: number): string {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** The latest entries of the audit trail. Real records only: nothing is derived or invented. */
export function RecentActivityPanel({ page, loading, failed, now }: { page?: AuditLogPage; loading: boolean; failed: boolean; now: number }) {
  if (failed) return null;
  const entries = (page?.items ?? []).slice(0, 8);
  return (
    <Panel id="recent-activity" title="Recent Activity" action={{ href: '/admin/audit-trail', label: 'Audit Trail' }}>
      {loading ? (
        <PanelLoading label="Loading recent activity" className="m-4 h-24" />
      ) : entries.length === 0 ? (
        <PanelEmpty>No activity recorded yet.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {entries.map((entry) => (
            <li key={entry.id} className="px-5 py-2.5 sm:px-6">
              <p className="text-sm text-[#1C1917]">
                <span className="font-medium capitalize">{words(entry.action)}</span>
                {entry.recordLabel && (entry.recordHref
                  ? <> · <Link href={entry.recordHref} className={`rounded text-[#2F4A2F] hover:underline ${FOCUS_RING}`}>{entry.recordLabel}</Link></>
                  : <> · {entry.recordLabel}</>)}
              </p>
              <p className="text-xs text-[#78716C]">
                <span className="capitalize">{words(entry.entityType)}</span> · <Meta>{entry.performedBy}</Meta>
                {now > 0 && <> · <Meta><time dateTime={entry.createdAt}>{ago(entry.createdAt, now)}</time></Meta></>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
