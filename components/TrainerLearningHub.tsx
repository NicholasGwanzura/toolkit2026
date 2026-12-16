'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, MapPin, Pencil, Plus, Ticket, Users, XCircle } from 'lucide-react';
import { useTrainingSessions, cancelTrainingSession } from '@/lib/api';
import type { UserSession } from '@/lib/auth';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { COMPACT_BUTTON, COMPACT_ICON } from '@/components/ui/compact';
import { Notice } from '@/components/dashboard/DashboardCard';
import { PlanTrainingFlow } from '@/components/training/PlanTrainingFlow';
import { TrainingApprovalBadge } from '@/components/training/TrainingApprovalBadge';
import { BTN_PRIMARY } from '@/components/supplier/styles';
import { isApprovedStatus, ownsSession } from '@/lib/training-approval';
import type { TrainingSession } from '@/types/index';

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

export default function TrainerLearningHub({ session }: { session: UserSession }) {
  const { data: sessionsData, isLoading: sessionsLoading } = useTrainingSessions();
  const sessions = useMemo(() => sessionsData ?? [], [sessionsData]);
  const [notice, setNotice] = useState('');
  const [planning, setPlanning] = useState<{ existing?: TrainingSession } | null>(null);
  const [toCancel, setToCancel] = useState<TrainingSession | null>(null);
  const [summaryReferenceTime] = useState(() => Date.now());

  const isAdmin = session.role === 'org_admin';
  const mine = useMemo(
    () => (isAdmin ? sessions : sessions.filter((entry) => ownsSession({ createdBy: undefined, trainerEmail: entry.trainerEmail }, { id: session.id, email: session.email }))),
    [isAdmin, session.email, session.id, sessions],
  );
  // Pending and rejected plans first, so the trainer sees what needs attention.
  const ordered = useMemo(() => {
    const rank = (s: TrainingSession) => (s.status === 'rejected' ? 0 : s.status === 'pending_approval' ? 1 : 2);
    return [...mine].sort((a, b) => rank(a) - rank(b) || new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [mine]);

  const approved = useMemo(() => mine.filter((entry) => isApprovedStatus(entry.status)), [mine]);
  const summary = useMemo(() => ({
    awaiting: mine.filter((entry) => entry.status === 'pending_approval').length,
    upcoming: approved.filter((entry) => new Date(entry.startDate).getTime() >= summaryReferenceTime).length,
    seatsRemaining: approved.reduce((sum, entry) => sum + entry.seatsRemaining, 0),
    expectedRevenue: approved.reduce((sum, entry) => sum + ((entry.seats - entry.seatsRemaining) * entry.feeUsd), 0),
  }), [approved, mine, summaryReferenceTime]);

  const handleCancelTraining = async (entry: TrainingSession) => {
    setToCancel(null);
    try {
      await cancelTrainingSession(entry.id);
      setNotice(`${entry.title} cancelled.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to cancel the training session.');
    }
  };

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Awaiting Approval" value={summary.awaiting} hint="Plans HEVACRAZ has not yet decided" icon={CalendarDays} />
        <MetricCard label="Upcoming Trainings" value={summary.upcoming} hint="Approved sessions still ahead" icon={CalendarDays} />
        <MetricCard label="Seats Open" value={summary.seatsRemaining} hint="Remaining seats on approved sessions" icon={Users} />
        <MetricCard label="Expected Revenue" value={`$${summary.expectedRevenue}`} hint="Projected from booked seats" icon={Ticket} />
      </section>

      <article className="border border-[#E5E0DB] bg-white p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1C1917]">Your Trainings</h2>
            <p className="mt-1 text-sm leading-6 text-[#57534E]">
              {isAdmin
                ? 'Trainings you add go straight onto the calendar. Trainer plans wait in Training Approvals.'
                : 'Plan a training and send it to HEVACRAZ. It appears on the public calendar once approved.'}
            </p>
          </div>
          <button type="button" onClick={() => { setNotice(''); setPlanning({}); }} className={BTN_PRIMARY}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Plan Training
          </button>
        </div>

        {notice && <div className="mb-4"><Notice tone="info" role="status">{notice}</Notice></div>}

        <div className="space-y-3">
          {sessionsLoading && <p className="text-sm text-[#78716C]">Loading training sessions…</p>}
          {!sessionsLoading && ordered.length === 0 && <p className="text-sm text-[#78716C]">No trainings planned yet.</p>}
          {ordered.map((item) => (
            <div key={item.id} className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-[#1C1917]">{item.title}</p>
                    <TrainingApprovalBadge status={item.status} />
                  </div>
                  <p className="mt-1 text-sm text-[#57534E]">{item.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#57534E]">
                    <span className="inline-flex items-center gap-2 font-mono text-[13px]"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {formatDate(item.startDate)}</span>
                    <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" aria-hidden="true" /> {item.venue}, {item.province}</span>
                    <span className="inline-flex items-center gap-2 font-mono text-[13px]"><Ticket className="h-4 w-4" aria-hidden="true" /> ${item.feeUsd}</span>
                    <span className="inline-flex items-center gap-2 font-mono text-[13px]"><Users className="h-4 w-4" aria-hidden="true" /> {item.seatsRemaining}/{item.seats}</span>
                  </div>
                  {item.status === 'rejected' && (
                    <p className="mt-3 border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                      <span className="font-semibold">HEVACRAZ rejected this plan.</span> {item.reviewNote ?? 'No reason was recorded.'} Edit it and submit it again.
                    </p>
                  )}
                  {item.status === 'pending_approval' && item.editedAfterApproval && (
                    <p className="mt-3 text-xs text-[#78350F]">Edited after approval. It is hidden from the public calendar until HEVACRAZ approves it again.</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => { setNotice(''); setPlanning({ existing: item }); }} className={COMPACT_BUTTON}>
                    <Pencil className={COMPACT_ICON} aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setToCancel(item)}
                    className="inline-flex h-7 items-center gap-1.5 border border-red-200 bg-white px-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    <XCircle className={COMPACT_ICON} aria-hidden="true" /> Cancel
                  </button>
                </div>
              </div>
              {!isAdmin && isApprovedStatus(item.status) && (
                <p className="mt-3 text-xs text-[#78716C]">Editing the title, dates, venue, fee or seats sends an approved training back to HEVACRAZ for approval.</p>
              )}
            </div>
          ))}
        </div>
      </article>

      {planning && (
        <PlanTrainingFlow
          existing={planning.existing}
          region={session.region}
          isAdmin={isAdmin}
          onClose={() => setPlanning(null)}
          onDone={(message) => { setPlanning(null); setNotice(message); }}
        />
      )}
      <ConfirmModal open={toCancel !== null} title={`Cancel "${toCancel?.title ?? ''}"?`} description="It will be removed from the training calendar." confirmLabel="Cancel Session" cancelLabel="Keep Session" onConfirm={() => { if (toCancel) void handleCancelTraining(toCancel); }} onCancel={() => setToCancel(null)} />
    </div>
  );
}

function MetricCard({ label, value, hint, icon: Icon }: { label: string; value: number | string; hint: string; icon: typeof CalendarDays }) {
  return (
    <article className="border border-[#E5E0DB] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#78716C]">{label}</p>
          <p className="mt-2 font-mono text-3xl font-bold text-[#1C1917]">{value}</p>
        </div>
        <div className="bg-[#F5F5F4] p-3 text-[#44403C]"><Icon className="h-5 w-5" aria-hidden="true" /></div>
      </div>
      <p className="mt-4 text-xs text-[#78716C]">{hint}</p>
    </article>
  );
}
