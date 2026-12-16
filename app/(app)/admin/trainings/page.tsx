'use client';

import { useMemo, useState } from 'react';
import { CalendarCheck, Clock } from 'lucide-react';
import { useTrainingSessions, approveTrainingSession, rejectTrainingSession, updateTrainingSession } from '@/lib/api';
import type { TrainingSession } from '@/types/index';
import { ReviewModal } from '@/components/admin/ReviewModal';
import { TrainingApprovalBadge } from '@/components/training/TrainingApprovalBadge';
import { useToast } from '@/components/ui/Toast';
import { COMPACT_PRIMARY, COMPACT_BUTTON } from '@/components/ui/compact';
import { controlClass } from '@/components/ui/field-styles';
import { EVENT_HOSTS, EVENT_HOST_LABELS, TRAINING_TYPE_LABELS, isEventHost, type EventHost } from '@/lib/event-types';
import { canReview } from '@/lib/training-approval';

const dateTime = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const dateOnly = (iso: string) =>
    new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

function waitingReason(session: TrainingSession) {
    const submitted = session.submittedAt ? dateOnly(session.submittedAt) : 'an earlier date';
    const base = `Submitted by ${session.trainerName} on ${submitted}; starts ${dateOnly(session.startDate)}.`;
    return session.editedAfterApproval ? `${base} Edited after approval.` : base;
}

export default function AdminTrainingsPage() {
    const { data, isLoading, mutate } = useTrainingSessions();
    const [reviewing, setReviewing] = useState<TrainingSession | null>(null);
    const [hostDraft, setHostDraft] = useState<EventHost>('hevacraz');
    const { success, error: toastError } = useToast();

    const changeHost = async (session: TrainingSession, host: EventHost) => {
        try {
            await updateTrainingSession(session.id, { host });
            await mutate();
            success(`Host set to ${EVENT_HOST_LABELS[host]}.`);
        } catch (err) {
            toastError(err instanceof Error ? err.message : 'The host could not be changed.');
        }
    };

    const { pending, others } = useMemo(() => {
        const all = data ?? [];
        return {
            pending: all.filter((s) => canReview(s.status)).sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? '')),
            others: all.filter((s) => !canReview(s.status)).sort((a, b) => b.startDate.localeCompare(a.startDate)),
        };
    }, [data]);

    const decide = async (session: TrainingSession, decision: 'approve' | 'reject', reason: string) => {
        if (hostDraft !== session.host) await updateTrainingSession(session.id, { host: hostDraft });
        if (decision === 'approve') await approveTrainingSession(session.id, reason);
        else await rejectTrainingSession(session.id, reason);
        success(decision === 'approve' ? 'Training approved and added to the calendar.' : 'Training rejected. The trainer has been told why.');
        setReviewing(null);
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-[#1C1917]">Training Approvals</h1>
                <p className="mt-1 text-[#78716C]">
                    Trainers plan trainings and HEVACRAZ approves them. A training appears on the public calendar only once approved.
                </p>
            </div>

            <section className="border border-[#E5E0DB] bg-white">
                <div className="flex items-center gap-2 border-b border-[#E5E0DB] px-5 py-4">
                    <Clock className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                    <h2 className="text-sm font-semibold text-[#1C1917]">Awaiting Approval ({pending.length})</h2>
                </div>
                {isLoading ? (
                    <p className="p-8 text-center text-sm text-[#78716C]">Loading…</p>
                ) : pending.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#78716C]">No trainings waiting for approval.</p>
                ) : (
                    <ul className="divide-y divide-[#E5E0DB]">
                        {pending.map((s) => (
                            <TrainingRow key={s.id} session={s} action={<button type="button" onClick={() => { setReviewing(s); setHostDraft(s.host); }} className={COMPACT_PRIMARY}>Review</button>} />
                        ))}
                    </ul>
                )}
            </section>

            <section className="border border-[#E5E0DB] bg-white">
                <div className="flex items-center gap-2 border-b border-[#E5E0DB] px-5 py-4">
                    <CalendarCheck className="h-4 w-4 text-[#A8A29E]" aria-hidden="true" />
                    <h2 className="text-sm font-semibold text-[#1C1917]">All Other Trainings ({others.length})</h2>
                </div>
                {others.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#78716C]">Nothing else yet.</p>
                ) : (
                    <ul className="divide-y divide-[#E5E0DB]">
                        {others.map((s) => (
                            <TrainingRow
                                key={s.id}
                                session={s}
                                action={<div className="flex flex-wrap items-center gap-2"><HostSelect session={s} onChange={(host) => void changeHost(s, host)} />{s.reviewNote ? <span className={`${COMPACT_BUTTON} cursor-default hover:border-[#E5E0DB] hover:bg-white`} title={s.reviewNote}>Has Reason</span> : null}</div>}
                            />
                        ))}
                    </ul>
                )}
            </section>

            {reviewing && (
                <ReviewModal
                    open
                    onClose={() => setReviewing(null)}
                    title={reviewing.title}
                    subtitle={`By ${reviewing.trainerName}`}
                    waitingReason={waitingReason(reviewing)}
                    details={[
                        { label: 'Title', value: reviewing.title },
                        { label: 'Trainer', value: `${reviewing.trainerName}${reviewing.trainerEmail ? ` (${reviewing.trainerEmail})` : ''}` },
                        { label: 'Starts', value: dateTime(reviewing.startDate), mono: true },
                        { label: 'Ends', value: dateTime(reviewing.endDate), mono: true },
                        { label: 'Type Of Training', value: TRAINING_TYPE_LABELS[reviewing.trainingType] ?? reviewing.trainingType },
                        {
                            label: 'Host',
                            value: (
                                <select
                                    aria-label="Host"
                                    value={hostDraft}
                                    onChange={(e) => { if (isEventHost(e.target.value)) setHostDraft(e.target.value); }}
                                    className={controlClass('select', { size: 'sm', className: '!w-auto' })}
                                >
                                    {EVENT_HOSTS.map((h) => <option key={h} value={h}>{EVENT_HOST_LABELS[h]}</option>)}
                                </select>
                            ),
                        },
                        { label: 'Venue', value: reviewing.venue },
                        { label: 'Province', value: reviewing.province },
                        { label: 'Seats', value: String(reviewing.seats), mono: true },
                        { label: 'Summary', value: <span className="whitespace-pre-line">{reviewing.summary}</span> },
                    ]}
                    checks={[
                        { id: 'accredited', label: 'The trainer is accredited for this content.' },
                        { id: 'venue', label: 'The venue and dates are suitable.' },
                        { id: 'seats', label: 'The seat count is reasonable.' },
                    ]}
                    approveLabel="Approve Training"
                    rejectLabel="Reject Training"
                    rejectHint="The trainer will see this and can edit and resubmit."
                    onDecision={(decision, reason) => decide(reviewing, decision, reason)}
                />
            )}
        </div>
    );
}

function TrainingRow({ session, action }: { session: TrainingSession; action: React.ReactNode }) {
    return (
        <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#1C1917]">{session.title}</p>
                    <TrainingApprovalBadge status={session.status} />
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 xl:grid-cols-4">
                    {[
                        { label: 'Trainer', value: session.trainerName, mono: false },
                        { label: 'Venue', value: `${session.venue}, ${session.province}`, mono: false },
                        { label: 'Starts', value: dateTime(session.startDate), mono: true },
                        { label: 'Seats', value: `${session.seats} seats`, mono: true },
                        { label: 'Type', value: TRAINING_TYPE_LABELS[session.trainingType] ?? session.trainingType, mono: false },
                        { label: 'Host', value: EVENT_HOST_LABELS[session.host] ?? session.host, mono: false },
                    ].map((item) => (
                        <div key={item.label} className="min-w-0">
                            <dt className="text-[11px] font-medium text-[#78716C]">{item.label}</dt>
                            <dd className={`break-words text-xs text-[#1C1917] ${item.mono ? 'font-mono' : ''}`}>{item.value}</dd>
                        </div>
                    ))}
                </dl>
                {session.editedAfterApproval && <p className="mt-1 text-xs text-[#78350F]">Edited after approval</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </li>
    );
}

function HostSelect({ session, onChange }: { session: TrainingSession; onChange: (host: EventHost) => void }) {
    return (
        <select
            aria-label={`Host for ${session.title}`}
            value={session.host}
            onChange={(e) => { if (isEventHost(e.target.value)) onChange(e.target.value); }}
            className={controlClass('select', { size: 'sm', className: '!w-auto' })}
        >
            {EVENT_HOSTS.map((h) => <option key={h} value={h}>{EVENT_HOST_LABELS[h]}</option>)}
        </select>
    );
}
