'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { SupplierReorder, ReorderStatus } from '@/lib/platformStore';
import { StatusPill, type PillTone } from '@/components/dashboard/DashboardCard';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList } from '@/components/ui/DetailList';
import { BADGE_SIZE, COMPACT_BUTTON, COMPACT_PRIMARY } from '@/components/ui/compact';
import { GasDetailsCard } from '@/components/refrigerant/GasDetailsCard';
import { reorderStages, type StageState } from '@/lib/reorder-gas';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { cn } from '@/lib/utils';

export const STATUS_LABEL: Record<ReorderStatus, string> = {
    pending_hevacraz: 'Pending HEVACRAZ',
    pending_nou: 'Pending NOU',
    approved: 'Approved',
    rejected: 'Rejected',
};

export const STATUS_TONE: Record<ReorderStatus, PillTone> = {
    pending_hevacraz: 'warning',
    pending_nou: 'warning',
    approved: 'ok',
    rejected: 'danger',
};

export const typeLabel = (type: SupplierReorder['reorderType']) => (type === 'recovery' ? 'Recovery Return' : 'Purchase');

const DOT: Record<StageState, string> = {
    done: 'border-[#5A7D5A] bg-[#5A7D5A]',
    current: 'border-[#1C1917] bg-white',
    upcoming: 'border-[#D6D3D1] bg-white',
    rejected: 'border-red-700 bg-red-700',
};
const LABEL: Record<StageState, string> = {
    done: 'text-[#1C1917]',
    current: 'text-[#1C1917]',
    upcoming: 'text-[#78716C]',
    rejected: 'text-red-800',
};

/** Submitted, HEVACRAZ, NOU, then Approved or Rejected, each with its date once it has happened. */
export function ReorderTimeline({ reorder }: { reorder: SupplierReorder }) {
    const stages = reorderStages(reorder);
    return (
        <ol className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4" aria-label="Reorder progress">
            {stages.map((stage) => (
                <li key={stage.key} className="min-w-0 border-t-2 pt-2" style={{ borderColor: stage.state === 'done' ? '#5A7D5A' : stage.state === 'rejected' ? '#B91C1C' : stage.state === 'current' ? '#1C1917' : '#E5E0DB' }}>
                    <span className="flex items-center gap-2">
                        <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full border', DOT[stage.state])} aria-hidden="true" />
                        <span className={cn('text-xs font-semibold', LABEL[stage.state])}>{stage.label}</span>
                    </span>
                    <span className="mt-1 block font-mono text-xs text-[#57534E]">
                        {stage.date ? formatDay(stage.date) : stage.state === 'current' ? 'Waiting' : '—'}
                    </span>
                </li>
            ))}
        </ol>
    );
}

export function reorderRef(reorder: SupplierReorder) {
    return reorder.id.slice(0, 8).toUpperCase();
}

export function ReorderDrawer({ reorder, onClose, admin }: { reorder: SupplierReorder | null; onClose: () => void; admin?: boolean }) {
    const pending = reorder?.status === 'pending_hevacraz' || reorder?.status === 'pending_nou';
    return (
        <Drawer
            open={reorder !== null}
            onClose={onClose}
            title={reorder ? `Reorder ${reorder.gasType}` : 'Reorder'}
            description={reorder ? <span className="font-mono text-xs">{reorderRef(reorder)}</span> : undefined}
            size="lg"
            footer={admin && pending ? (
                <Link href="/suppliers/approvals" className={COMPACT_PRIMARY}>Open in Approvals</Link>
            ) : undefined}
        >
            {reorder && (
                <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={STATUS_TONE[reorder.status]}>{STATUS_LABEL[reorder.status]}</StatusPill>
                        <span className={`${BADGE_SIZE} border-[#E5E0DB] bg-[#F5F5F4] text-[#44403C]`}>{typeLabel(reorder.reorderType)}</span>
                    </div>
                    <ReorderTimeline reorder={reorder} />
                    {reorder.status === 'rejected' && reorder.rejectionReason && (
                        <p className="border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                            Rejected by {reorder.rejectedBy === 'hevacraz' ? 'HEVACRAZ' : 'NOU'}: {reorder.rejectionReason}
                        </p>
                    )}
                    <DetailList
                        columns={2}
                        items={[
                            { label: 'Supplier', value: reorder.vendorName },
                            { label: 'Gas', value: reorder.gasType, mono: true },
                            { label: 'Quantity', value: `${reorder.quantityKg.toLocaleString('en-GB')} kg`, mono: true },
                            { label: 'Type', value: typeLabel(reorder.reorderType) },
                            { label: 'Purpose', value: reorder.purpose },
                            { label: 'Supplier Notes', value: reorder.supplierNotes || 'None' },
                            { label: 'Submitted', value: formatDateTime(reorder.createdAt), mono: true },
                            { label: 'Reference', value: reorderRef(reorder), mono: true },
                            ...(reorder.hevacrazReviewedAt ? [{ label: 'HEVACRAZ Reviewed', value: `${formatDateTime(reorder.hevacrazReviewedAt)}${reorder.hevacrazReviewerName ? `, ${reorder.hevacrazReviewerName}` : ''}`, mono: true }] : []),
                            ...(reorder.nouReviewedAt ? [{ label: 'NOU Reviewed', value: `${formatDateTime(reorder.nouReviewedAt)}${reorder.nouReviewerName ? `, ${reorder.nouReviewerName}` : ''}`, mono: true }] : []),
                        ]}
                    />
                    <section aria-label="Gas details" className="space-y-2">
                        <h3 className="text-sm font-semibold text-[#1C1917]">About This Gas</h3>
                        <GasDetailsCard code={reorder.gasType} hideTitle />
                    </section>
                </div>
            )}
        </Drawer>
    );
}

/** One reorder as a stacked card: gas, quantity, stage timeline and status. Opens the drawer. */
export function ReorderCard({ reorder, showSupplier, onOpen }: { reorder: SupplierReorder; showSupplier?: boolean; onOpen: () => void }) {
    return (
        <li className="space-y-3 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold text-[#1C1917]">{reorder.gasType}</p>
                    {showSupplier && <p className="text-sm text-[#44403C]">{reorder.vendorName}</p>}
                    <p className="mt-0.5 font-mono text-[13px] text-[#57534E]">{reorder.quantityKg.toLocaleString('en-GB')} kg</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className={`${BADGE_SIZE} border-[#E5E0DB] bg-[#F5F5F4] text-[#44403C]`}>{typeLabel(reorder.reorderType)}</span>
                    <StatusPill tone={STATUS_TONE[reorder.status]}>{STATUS_LABEL[reorder.status]}</StatusPill>
                    <button type="button" onClick={onOpen} className={COMPACT_BUTTON} aria-label={`View details for ${reorder.gasType} reorder ${reorderRef(reorder)}`}>Details</button>
                </div>
            </div>
            <ReorderTimeline reorder={reorder} />
        </li>
    );
}

/** A reorder list with the drawer wired up. */
export function ReorderList({ reorders, showSupplier, admin }: { reorders: SupplierReorder[]; showSupplier?: boolean; admin?: boolean }) {
    const [openId, setOpenId] = useState<string | null>(null);
    const open = reorders.find((r) => r.id === openId) ?? null;
    return (
        <>
            <ul className="divide-y divide-[#E5E0DB]">
                {reorders.map((reorder) => (
                    <ReorderCard key={reorder.id} reorder={reorder} showSupplier={showSupplier} onOpen={() => setOpenId(reorder.id)} />
                ))}
            </ul>
            <ReorderDrawer reorder={open} onClose={() => setOpenId(null)} admin={admin} />
        </>
    );
}
