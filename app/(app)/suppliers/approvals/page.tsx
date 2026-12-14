'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import {
    useReorders,
    hevacrazApproveReorder,
    hevacrazRejectReorder,
    nouApproveReorder,
    nouRejectReorder,
} from '@/lib/api';
import { Dialog } from '@/components/course-management/Dialog';
import { Pager } from '@/components/ui/Pager';
import type { SupplierReorder, ReorderStatus } from '@/lib/platformStore';
import { CheckCircle2, Clock3, Inbox, ListChecks } from 'lucide-react';
import { DashboardHeader, Notice, Panel, PanelEmpty, PanelLoading, StatTile, StatusPill, type PillTone } from '@/components/dashboard/DashboardCard';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList, Meta } from '@/components/ui/DetailList';
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, INPUT, LABEL, formatDate as formatDateTime } from '@/components/supplier/styles';

const STATUS_LABEL: Record<ReorderStatus, string> = {
    pending_hevacraz: 'Pending HEVACRAZ',
    pending_nou: 'Pending NOU',
    approved: 'Approved',
    rejected: 'Rejected',
};

const STATUS_TONE: Record<ReorderStatus, PillTone> = {
    pending_hevacraz: 'warning',
    pending_nou: 'warning',
    approved: 'ok',
    rejected: 'danger',
};

const HISTORY_PAGE_SIZE = 10;

/** When the request was finally approved or rejected. */
const decidedAt = (r: SupplierReorder) => r.nouReviewedAt ?? r.hevacrazReviewedAt ?? r.createdAt;

function RejectModal({
    reorderGas,
    onConfirm,
    onCancel,
}: {
    reorderGas: string;
    onConfirm: (reason: string) => void;
    onCancel: () => void;
}) {
    const [reason, setReason] = useState('');
    return (
        <Dialog
            isOpen
            onOpenChange={open => { if (!open) onCancel(); }}
            title={`Reject reorder: ${reorderGas}`}
            description="Provide a reason. This will be visible to the vendor."
        >
            <label htmlFor="reject-reason" className={LABEL}>Rejection reason</label>
            <textarea
                id="reject-reason"
                autoFocus
                value={reason}
                onChange={e => setReason(e.target.value)}
                rows={4}
                className={`${INPUT} mt-1`}
            />
            <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                {!reason.trim() && <p className="mr-auto text-xs text-[#57534E]">Enter a reason to continue.</p>}
                <button type="button" onClick={onCancel} className={BTN_SECONDARY}>Cancel</button>
                <button
                    type="button"
                    onClick={() => { if (reason.trim()) onConfirm(reason.trim()); }}
                    disabled={!reason.trim()}
                    className={BTN_PRIMARY}
                >
                    Confirm Rejection
                </button>
            </div>
        </Dialog>
    );
}

function ConfirmModal({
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
            <div className="w-full max-w-md rounded-lg border border-[#E5E0DB] bg-white p-6">
                <h3 className="text-base font-semibold text-[#1C1917]">{title}</h3>
                <p className="mt-2 text-sm text-[#44403C]">{body}</p>
                <div className="mt-5 flex justify-end gap-3">
                    <button type="button" onClick={onCancel} className={BTN_SECONDARY}>Cancel</button>
                    <button type="button" autoFocus onClick={onConfirm} className={BTN_PRIMARY}>{confirmLabel}</button>
                </div>
            </div>
        </div>
    );
}

/** What this supplier has asked for before this request, to inform the decision. */
function supplierHistory(all: SupplierReorder[], current: SupplierReorder): string {
    const yearStart = `${new Date().getFullYear()}-01-01`;
    const earlier = all.filter(r => r.vendorId === current.vendorId && r.id !== current.id);
    const approvedThisYear = earlier.filter(r => r.status === 'approved' && r.reorderType !== 'recovery' && r.createdAt >= yearStart);
    const kg = approvedThisYear.reduce((sum, r) => sum + r.quantityKg, 0);
    const sameGasKg = approvedThisYear.filter(r => r.gasType === current.gasType).reduce((sum, r) => sum + r.quantityKg, 0);
    const rejected = earlier.filter(r => r.status === 'rejected').length;
    return `Supplier history: ${kg.toLocaleString()} kg of new stock approved this year (${sameGasKg.toLocaleString()} kg of ${current.gasType}), ${rejected} earlier request${rejected === 1 ? '' : 's'} rejected.`;
}

/** A table of reorder requests. `actions` adds a final column of per-row buttons. */
function ReorderTable({
    rows,
    onOpen,
    noteFor,
    historyFor,
    showStatus = true,
}: {
    rows: SupplierReorder[];
    onOpen?: (reorder: SupplierReorder) => void;
    noteFor?: (reorder: SupplierReorder) => string | undefined;
    historyFor?: (reorder: SupplierReorder) => string | undefined;
    showStatus?: boolean;
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-xs font-semibold text-[#57534E]">
                    <tr>
                        <th scope="col" className="px-5 py-3">Supplier</th>
                        <th scope="col" className="px-3 py-3">Request</th>
                        <th scope="col" className="px-3 py-3">Reviews</th>
                        {showStatus && <th scope="col" className="px-3 py-3">Status</th>}
                        {onOpen && <th scope="col" className="px-5 py-3"><span className="sr-only">Actions</span></th>}
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0DB]">
                    {rows.map(reorder => {
                        const note = noteFor?.(reorder);
                        const history = historyFor?.(reorder);
                        return (
                            <tr key={reorder.id} className="align-top">
                                <td className="px-5 py-3">
                                    <p className="font-semibold text-[#1C1917]">{reorder.vendorName}</p>
                                    <p className="text-xs text-[#57534E]">Submitted <Meta>{formatDateTime(reorder.createdAt)}</Meta></p>
                                </td>
                                <td className="px-3 py-3">
                                    <p className="font-semibold text-[#1C1917]">{reorder.gasType} <Meta>{reorder.quantityKg} kg</Meta></p>
                                    <p className="text-xs text-[#57534E]">{reorder.reorderType === 'recovery' ? 'Return of recovered gas' : 'Purchase of new stock'}</p>
                                    <p className="mt-1 text-[#44403C]">{reorder.purpose}</p>
                                    {reorder.supplierNotes && <p className="text-xs italic text-[#78716C]">Note: {reorder.supplierNotes}</p>}
                                    {history && <p className="mt-1 text-xs text-[#57534E]">{history}</p>}
                                    {note && <p className="mt-2 rounded-md border border-[#B45309]/40 bg-[#FEF3C7] px-3 py-2 text-xs text-[#78350F]">{note}</p>}
                                    {reorder.status === 'rejected' && reorder.rejectionReason && (
                                        <p className="mt-2 text-xs font-medium text-red-800">
                                            Rejected by {reorder.rejectedBy === 'hevacraz' ? 'HEVACRAZ' : 'NOU'}: {reorder.rejectionReason}
                                        </p>
                                    )}
                                </td>
                                <td className="px-3 py-3 text-xs text-[#57534E]">
                                    {reorder.hevacrazReviewedAt && <p>HEVACRAZ {formatDateTime(reorder.hevacrazReviewedAt)}{reorder.hevacrazReviewerName ? ` by ${reorder.hevacrazReviewerName}` : ''}</p>}
                                    {reorder.nouReviewedAt && <p>NOU {formatDateTime(reorder.nouReviewedAt)}{reorder.nouReviewerName ? ` by ${reorder.nouReviewerName}` : ''}</p>}
                                    {!reorder.hevacrazReviewedAt && !reorder.nouReviewedAt && <p>Not reviewed yet</p>}
                                </td>
                                {showStatus && <td className="px-3 py-3"><StatusPill tone={STATUS_TONE[reorder.status]}>{STATUS_LABEL[reorder.status]}</StatusPill></td>}
                                {onOpen && (
                                    <td className="px-5 py-2 text-right">
                                        <button type="button" onClick={() => onOpen(reorder)} aria-label={`Review ${reorder.vendorName} ${reorder.gasType} request`} className={BTN_SECONDARY}>Review</button>
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

export default function ApprovalsPage() {
    const { user: session, isLoading } = useAuth();
    const { data: reorders, error } = useReorders();

    const [rejectTarget, setRejectTarget] = useState<{ id: string; gas: string; role: 'hevacraz' | 'nou' } | null>(null);
    const [acting, setActing] = useState(false);
    const [openId, setOpenId] = useState<string | null>(null);
    const [historySearch, setHistorySearch] = useState('');
    const [historyPage, setHistoryPage] = useState(1);
    const [notice, setNotice] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
    const [confirmTarget, setConfirmTarget] = useState<{ reorder: SupplierReorder; stage: 'hevacraz' | 'nou' } | null>(null);

    if (isLoading) {
        return <PanelLoading label="Loading reorder approvals" className="h-40" />;
    }

    if (!session || (session.role !== 'org_admin' && session.role !== 'nou_officer')) {
        return <Notice tone="danger" role="alert">Access restricted. This page is for HEVACRAZ administrators and NOU officers only.</Notice>;
    }

    if (error) {
        return <Notice tone="danger" role="alert">Failed to load reorders. {error.message}</Notice>;
    }

    if (reorders === undefined) {
        return <PanelLoading label="Loading reorder approvals" className="h-40" />;
    }

    // HEVACRAZ review is for org_admin and NOU sign-off is for nou_officer. The API enforces the
    // roles and also requires two distinct reviewers by comparing account IDs between stages.
    const canHevacraz = session.role === 'org_admin';
    const canNou = session.role === 'nou_officer';

    async function run(action: () => Promise<unknown>, successText: string) {
        setActing(true);
        setNotice(null);
        try {
            await action();
            setNotice({ kind: 'success', text: successText });
        } catch (err) {
            setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'That action failed. Try again.' });
        } finally {
            setActing(false);
        }
    }

    async function handleConfirmApprove() {
        if (!confirmTarget) return;
        const { reorder, stage } = confirmTarget;
        setConfirmTarget(null);
        if (stage === 'hevacraz') {
            await run(() => hevacrazApproveReorder(reorder.id), `Approved ${reorder.quantityKg} kg of ${reorder.gasType} and sent it to NOU for the second review.`);
        } else {
            await run(() => nouApproveReorder(reorder.id), `Gave final approval to ${reorder.quantityKg} kg of ${reorder.gasType}. ${reorder.vendorName} has been notified.`);
        }
    }

    async function handleRejectConfirm(reason: string) {
        if (!rejectTarget) return;
        const target = rejectTarget;
        setRejectTarget(null);
        await run(
            () => (target.role === 'hevacraz' ? hevacrazRejectReorder(target.id, reason) : nouRejectReorder(target.id, reason)),
            `Rejected the ${target.gas} reorder. The vendor has been notified with your reason.`,
        );
    }

    const pendingHevacraz = reorders.filter(r => r.status === 'pending_hevacraz');
    const pendingNou = reorders.filter(r => r.status === 'pending_nou');
    const history = reorders
        .filter(r => r.status === 'approved' || r.status === 'rejected')
        .sort((a, b) => decidedAt(b).localeCompare(decidedAt(a)));
    const query = historySearch.trim().toLowerCase();
    const matching = history.filter(r => !query || [r.vendorName, r.gasType, r.purpose, r.hevacrazReviewerName, r.nouReviewerName, STATUS_LABEL[r.status]]
        .some(value => value?.toLowerCase().includes(query)));
    const currentPage = Math.min(historyPage, Math.max(1, Math.ceil(matching.length / HISTORY_PAGE_SIZE)));
    const shown = matching.slice((currentPage - 1) * HISTORY_PAGE_SIZE, currentPage * HISTORY_PAGE_SIZE);

    const opened = openId ? reorders.find(r => r.id === openId) ?? null : null;
    const drawerStage: 'hevacraz' | 'nou' | null =
        opened?.status === 'pending_hevacraz' && canHevacraz ? 'hevacraz'
        : opened?.status === 'pending_nou' && canNou ? 'nou'
        : null;
    const drawerBlocked = drawerStage === 'nou' && opened?.hevacrazReviewerId === session.id;

    const hevacrazQueue = (
        <Panel
            id="pending-hevacraz"
            title="Pending HEVACRAZ Review"
            subtitle={`${pendingHevacraz.length} request${pendingHevacraz.length !== 1 ? 's' : ''} ${canHevacraz ? 'awaiting your review' : 'still with HEVACRAZ. They reach you once HEVACRAZ approves them.'}`}
        >
            {pendingHevacraz.length === 0 ? (
                <PanelEmpty icon={Inbox}>No pending requests at this stage.</PanelEmpty>
            ) : (
                <ReorderTable rows={pendingHevacraz} showStatus={false} onOpen={(r) => setOpenId(r.id)} />
            )}
        </Panel>
    );

    const nouQueue = (
        <Panel
            id="pending-nou"
            title="Pending NOU Review"
            subtitle={`${pendingNou.length} request${pendingNou.length !== 1 ? 's' : ''} approved by HEVACRAZ and awaiting NOU sign-off`}
        >
            {pendingNou.length === 0 ? (
                <PanelEmpty icon={Inbox}>No requests awaiting NOU review at this time.</PanelEmpty>
            ) : (
                <ReorderTable
                    rows={pendingNou}
                    showStatus={false}
                    onOpen={(r) => setOpenId(r.id)}
                    historyFor={(reorder) => supplierHistory(reorders, reorder)}
                    noteFor={(reorder) => reorder.hevacrazReviewerId === session.id
                        ? 'You gave the first approval. A different reviewer must complete the NOU review.'
                        : undefined}
                />
            )}
        </Panel>
    );

    return (
        <div className="space-y-6">
            <DashboardHeader title="Reorder Approvals" subtitle="Review and approve vendor reorder requests across both stages." />

            <section aria-label="Reorder figures" className="grid gap-4 sm:grid-cols-3">
                <StatTile label="Awaiting HEVACRAZ" value={pendingHevacraz.length} note="First review" icon={Clock3} attention={pendingHevacraz.length > 0 && canHevacraz} />
                <StatTile label="Awaiting NOU" value={pendingNou.length} note="Second review and final sign-off" icon={ListChecks} attention={pendingNou.length > 0 && canNou} />
                <StatTile label="Completed" value={history.length} note="Approved or rejected, all vendors" icon={CheckCircle2} />
            </section>

            {notice && (
                <div className="flex items-start gap-3">
                    <div className="flex-1">
                        <Notice tone={notice.kind === 'error' ? 'danger' : 'success'} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</Notice>
                    </div>
                    <button type="button" onClick={() => setNotice(null)} className={BTN_SECONDARY}>Dismiss</button>
                </div>
            )}

            {/* Each reviewer sees the queue they can act on first. */}
            {canNou ? <>{nouQueue}{hevacrazQueue}</> : <>{hevacrazQueue}{nouQueue}</>}

            <Panel id="completed-reorders" title="Completed Reorders" subtitle={`${history.length} completed (approved and rejected) across all vendors`}>
                {history.length === 0 ? (
                    <PanelEmpty icon={Inbox}>No completed reorders yet.</PanelEmpty>
                ) : (
                    <div>
                        <div className="border-b border-[#E5E0DB] p-4 sm:px-6">
                            <label htmlFor="history-search" className={LABEL}>Search completed reorders</label>
                            <input
                                id="history-search"
                                type="search"
                                value={historySearch}
                                onChange={e => { setHistorySearch(e.target.value); setHistoryPage(1); }}
                                placeholder="Supplier, gas, reviewer or status"
                                className={`${INPUT} mt-1 max-w-sm`}
                            />
                        </div>
                        {matching.length === 0
                            ? <PanelEmpty icon={Inbox}>No completed reorders match your search.</PanelEmpty>
                            : <ReorderTable rows={shown} />}
                        <div className="px-4 pb-4 sm:px-6">
                            <Pager page={currentPage} pageSize={HISTORY_PAGE_SIZE} total={matching.length} onPage={setHistoryPage} />
                        </div>
                    </div>
                )}
            </Panel>

            {opened && (
                <Drawer
                    open
                    onClose={() => setOpenId(null)}
                    title={`${opened.gasType}, ${opened.quantityKg} kg`}
                    description={<StatusPill tone={STATUS_TONE[opened.status]}>{STATUS_LABEL[opened.status]}</StatusPill>}
                    footer={drawerStage ? (
                        <div className="space-y-2">
                            {drawerBlocked && <p className="text-xs text-[#78350F]">You gave the first approval. A different reviewer must complete the NOU review, so these buttons are disabled for you.</p>}
                            <div className="flex flex-wrap justify-end gap-2">
                                <button type="button" onClick={() => { setRejectTarget({ id: opened.id, gas: opened.gasType, role: drawerStage }); setOpenId(null); }} disabled={acting || drawerBlocked} className={BTN_DANGER}>Reject</button>
                                <button type="button" onClick={() => { setConfirmTarget({ reorder: opened, stage: drawerStage }); setOpenId(null); }} disabled={acting || drawerBlocked} className={BTN_PRIMARY}>
                                    {drawerStage === 'hevacraz' ? 'Approve and Send to NOU' : 'Approve'}
                                </button>
                            </div>
                        </div>
                    ) : undefined}
                >
                    <div className="space-y-6">
                        <DetailList
                            items={[
                                { label: 'Supplier', value: opened.vendorName },
                                { label: 'Type', value: opened.reorderType === 'recovery' ? 'Return of recovered gas' : 'Purchase of new stock' },
                                { label: 'Gas type', value: opened.gasType },
                                { label: 'Quantity', value: `${opened.quantityKg} kg`, mono: true },
                                { label: 'Submitted', value: formatDateTime(opened.createdAt), mono: true },
                                { label: 'Request ID', value: opened.id.slice(0, 8).toUpperCase(), mono: true },
                                { label: 'Purpose', value: opened.purpose },
                                { label: 'Supplier notes', value: opened.supplierNotes || 'None' },
                                { label: 'HEVACRAZ review', value: opened.hevacrazReviewedAt ? `${formatDateTime(opened.hevacrazReviewedAt)}${opened.hevacrazReviewerName ? `, ${opened.hevacrazReviewerName}` : ''}` : 'Not reviewed yet', mono: true },
                                { label: 'NOU review', value: opened.nouReviewedAt ? `${formatDateTime(opened.nouReviewedAt)}${opened.nouReviewerName ? `, ${opened.nouReviewerName}` : ''}` : 'Not reviewed yet', mono: true },
                            ]}
                        />
                        <p className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3 text-sm text-[#44403C]">{supplierHistory(reorders, opened)}</p>
                    </div>
                </Drawer>
            )}

            {confirmTarget && (
                <ConfirmModal
                    title={confirmTarget.stage === 'hevacraz' ? 'Approve and send to NOU?' : 'Give final approval?'}
                    body={
                        confirmTarget.stage === 'hevacraz'
                            ? `${confirmTarget.reorder.vendorName} is asking for ${confirmTarget.reorder.quantityKg} kg of ${confirmTarget.reorder.gasType} (${confirmTarget.reorder.reorderType === 'recovery' ? 'return of recovered gas' : 'purchase of new stock'}). A different administrator must then give the NOU approval.`
                            : `This is the final approval for ${confirmTarget.reorder.quantityKg} kg of ${confirmTarget.reorder.gasType}. It counts toward national reporting and the vendor is notified.`
                    }
                    confirmLabel={confirmTarget.stage === 'hevacraz' ? 'Approve and Send' : 'Give Final Approval'}
                    onConfirm={handleConfirmApprove}
                    onCancel={() => setConfirmTarget(null)}
                />
            )}

            {rejectTarget && (
                <RejectModal
                    reorderGas={rejectTarget.gas}
                    onConfirm={handleRejectConfirm}
                    onCancel={() => setRejectTarget(null)}
                />
            )}
        </div>
    );
}
