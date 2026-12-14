'use client';

import { useState } from 'react';
import { Clock3, CheckCircle2, XCircle } from 'lucide-react';
import type { RewardRedemption } from '@/types/index';
import { controlClass } from '@/components/ui/field-styles';

export function formatDate(value: string) {
    return new Intl.DateTimeFormat('en-ZW', { dateStyle: 'medium' }).format(new Date(value));
}

const STATUS = {
    requested: { label: 'Waiting for Review', icon: Clock3, style: 'bg-amber-50 text-amber-700' },
    fulfilled: { label: 'Fulfilled', icon: CheckCircle2, style: 'bg-[#EEF3EE] text-[#2F4A2F]' },
    rejected: { label: 'Not Approved', icon: XCircle, style: 'bg-red-50 text-red-700' },
} as const;

export function StatusChip({ status }: { status: RewardRedemption['status'] }) {
    const { label, icon: Icon, style } = STATUS[status];
    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${style}`}>
            <Icon className="h-3 w-3" aria-hidden="true" />
            {label}
        </span>
    );
}

/** Every request the person has made, newest first, with the reason when one was rejected. */
export function RedemptionHistory({ redemptions }: { redemptions: RewardRedemption[] }) {
    const [showAll, setShowAll] = useState(false);
    if (redemptions.length === 0) return null;
    const visible = showAll ? redemptions : redemptions.slice(0, 5);
    return (
        <section>
            <h2 className="mb-4 text-lg font-semibold text-[#1C1917]">My Redemption Requests</h2>
            <ul className="space-y-2">
                {visible.map(redemption => (
                    <li key={redemption.id} className="rounded-lg border border-[#E5E0DB] bg-white p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-[#1C1917]">{redemption.rewardTitle}</span>
                            <StatusChip status={redemption.status} />
                        </div>
                        <p className="mt-1 text-xs text-[#78716C]">
                            {redemption.pointsCost} points · requested {formatDate(redemption.requestedAt)}
                            {redemption.resolvedAt ? ` · decided ${formatDate(redemption.resolvedAt)}` : ''}
                        </p>
                        {redemption.status === 'rejected' && redemption.notes && (
                            <p className="mt-2 border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                                <span className="font-semibold">Reason:</span> {redemption.notes}. Your points are available again.
                            </p>
                        )}
                    </li>
                ))}
            </ul>
            {redemptions.length > 5 && (
                <button type="button" onClick={() => setShowAll(v => !v)} className="mt-3 text-xs font-semibold text-[#B45309] underline">
                    {showAll ? 'Show Fewer' : `Show all ${redemptions.length}`}
                </button>
            )}
        </section>
    );
}

/** Tells the person how far they are from a reward instead of just greying the button out. */
export function PointsHint({ available, cost, loading }: { available: number; cost: number; loading: boolean }) {
    if (loading) return <p className="text-xs text-[#78716C]">Checking your balance…</p>;
    if (available >= cost) return <p className="text-xs font-medium text-[#2F4A2F]">You have enough points</p>;
    const percent = Math.min(100, Math.round((available / cost) * 100));
    return (
        <div>
            <p className="text-xs text-[#78716C]">{cost - available} more points needed</p>
            <div className="mt-1 h-1.5 w-full bg-[#F5F5F4]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Progress toward this reward">
                <div className="h-1.5 bg-[#1C1917]" style={{ width: `${percent}%` }} />
            </div>
        </div>
    );
}

export function ConfirmModal({
    title,
    body,
    confirmLabel,
    onConfirm,
    onCancel,
}: {
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onKeyDown={e => { if (e.key === 'Escape') onCancel(); }}
        >
            <div className="w-full max-w-md rounded-xl border border-[#E5E0DB] bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-[#1C1917]">{title}</h3>
                <p className="mt-2 text-sm text-[#57534E]">{body}</p>
                <div className="mt-5 flex justify-end gap-3">
                    <button type="button" onClick={onCancel} className="border border-[#E5E0DB] px-4 py-2 text-sm font-semibold text-[#57534E] hover:bg-[#FAFAF9]">Cancel</button>
                    <button type="button" autoFocus onClick={onConfirm} className="bg-[#1C1917] px-4 py-2 text-sm font-semibold text-white hover:bg-[#44403C]">{confirmLabel}</button>
                </div>
            </div>
        </div>
    );
}

export function ReasonModal({
    title,
    description,
    confirmLabel,
    onConfirm,
    onCancel,
}: {
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: (reason: string) => void;
    onCancel: () => void;
}) {
    const [reason, setReason] = useState('');
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onKeyDown={e => { if (e.key === 'Escape') onCancel(); }}
        >
            <div className="w-full max-w-md rounded-xl border border-[#E5E0DB] bg-white p-6 shadow-sm">
                <h3 className="text-base font-semibold text-[#1C1917]">{title}</h3>
                <p className="mt-2 text-sm text-[#78716C]">{description}</p>
                <textarea
                    autoFocus
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    rows={4}
                    aria-label="Reason"
                    className={controlClass('textarea', { className: 'mt-4' })}
                />
                <div className="mt-4 flex justify-end gap-3">
                    <button type="button" onClick={onCancel} className="border border-[#E5E0DB] px-4 py-2 text-sm font-semibold text-[#57534E] hover:bg-[#FAFAF9]">Cancel</button>
                    <button type="button" disabled={reason.trim().length < 3} onClick={() => onConfirm(reason.trim())} className="bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
