'use client';

import { History } from 'lucide-react';
import { useAuditLog } from '@/lib/api';

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

function actionLabel(action: string) {
  return action.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

export function AuditTrail({ entityType, entityId }: { entityType: 'technician_application' | 'membership'; entityId: string }) {
  const { data, isLoading } = useAuditLog({ entityType, entityId });
  const events = data ?? [];

  if (isLoading) {
    return <div className="p-6 text-sm text-[#78716C]">Loading audit trail…</div>;
  }

  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-6 text-center text-sm text-[#78716C]">
        <History className="mx-auto mb-2 h-6 w-6 text-[#A8A29E]" />
        No audit events recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {events.map((event) => (
        <div key={event.id} className="rounded-lg border border-[#E5E0DB] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#1C1917]">{actionLabel(event.action)}</span>
            <span className="text-xs text-[#78716C]">{formatDate(event.createdAt)}</span>
          </div>
          <p className="mt-1 text-xs text-[#78716C]">
            By {event.performedBy}
            {event.performedByRole ? ` (${event.performedByRole.replace('_', ' ')})` : ''}
            {event.previousStatus && event.newStatus ? ` · ${event.previousStatus} → ${event.newStatus}` : ''}
          </p>
          {event.notes && <p className="mt-2 text-xs text-[#57534E]">{event.notes}</p>}
        </div>
      ))}
    </div>
  );
}
