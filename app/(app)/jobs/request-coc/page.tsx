'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FileText, Plus } from 'lucide-react';
import { useCocRequests, useInstallations, usePlannerJobs } from '@/lib/api';
import { CocPdfButton } from '@/components/CocPdfButton';
import { RequestCocFlow } from '@/components/coc/RequestCocFlow';
import { DashboardHeader, Notice, Panel, PanelEmpty, PanelLoading } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import { COMPACT_BUTTON } from '@/components/ui/compact';
import { DetailList } from '@/components/ui/DetailList';
import { Drawer } from '@/components/ui/Drawer';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { sectorLabel } from '@/lib/coc-eligibility';
import type { CocRequest } from '@/types/index';

const STATUS_LABEL: Record<string, { status: string; label: string }> = {
    submitted: { status: 'pending', label: 'Submitted' },
    approved: { status: 'approved', label: 'Approved' },
    rejected: { status: 'rejected', label: 'Rejected' },
};

function CocStatus({ request }: { request: CocRequest }) {
    const entry = STATUS_LABEL[request.status] ?? { status: request.status, label: request.status };
    return <StatusBadge status={entry.status} label={entry.label} />;
}

function RequestDetails({ request, onClose }: { request: CocRequest; onClose: () => void }) {
    return (
        <Drawer
            open
            onClose={onClose}
            title={request.clientName}
            description={<span className="font-mono">{request.certificateNumber}</span>}
            footer={request.status === 'approved' ? <div className="flex justify-end"><CocPdfButton request={request} /></div> : undefined}
        >
            <div className="space-y-6">
                <CocStatus request={request} />
                {request.status === 'rejected' && (
                    <Notice tone="danger" role="status">
                        <span className="block">HEVACRAZ did not approve this request.</span>
                        <span className="mt-1 block font-normal">{request.reviewNote || 'No reason was recorded.'}</span>
                    </Notice>
                )}
                <DetailList
                    columns={2}
                    items={[
                        { label: 'Certificate Number', value: request.certificateNumber, mono: true },
                        { label: 'Client', value: request.clientName },
                        { label: 'Site', value: request.location },
                        { label: 'Sector', value: sectorLabel(request.sector) },
                        { label: 'Equipment', value: request.equipmentType },
                        { label: 'Refrigerant', value: request.refrigerantCode ?? 'Not recorded', mono: !!request.refrigerantCode },
                        { label: 'Charge', value: request.chargeKg != null ? `${request.chargeKg.toLocaleString('en-GB')} kg` : 'Not recorded', mono: request.chargeKg != null },
                        { label: 'Serial Number', value: request.serialNumber ?? 'Not provided', mono: !!request.serialNumber },
                        { label: 'Installation Date', value: formatDay(request.installationDate), mono: true },
                        { label: 'Submitted', value: formatDateTime(request.submittedAt), mono: true },
                        { label: 'Evidence Photos', value: String(request.evidenceImages?.length ?? 0), mono: true },
                        { label: 'Checklist', value: request.checklistSnapshot ? `${request.checklistSnapshot.completedItems} of ${request.checklistSnapshot.totalItems} items done` : 'None attached', mono: !!request.checklistSnapshot },
                        ...(request.reviewedBy ? [{ label: 'Reviewed By', value: request.reviewedBy }] : []),
                        ...(request.reviewedAt ? [{ label: 'Reviewed', value: formatDateTime(request.reviewedAt), mono: true }] : []),
                        ...(request.issuedDate ? [{ label: 'Issued', value: formatDay(request.issuedDate), mono: true }] : []),
                    ]}
                />
                {request.details && <DetailList columns={1} items={[{ label: 'Installation Details', value: <span className="whitespace-pre-wrap">{request.details}</span> }]} />}
            </div>
        </Drawer>
    );
}

function CocPage() {
    const searchParams = useSearchParams();
    const jobId = searchParams.get('jobId');
    const preselect = searchParams.get('installationId') ?? undefined;

    const { data: plannerJobs } = usePlannerJobs();
    const job = plannerJobs?.find((j) => j.id === jobId) ?? null;
    const { data: requests } = useCocRequests();
    const { data: installations } = useInstallations();
    const [flowOpen, setFlowOpen] = useState(Boolean(preselect));
    const [message, setMessage] = useState('');
    const [openId, setOpenId] = useState<string | null>(null);

    const recordHref = `/field-toolkit?${new URLSearchParams({
        tab: 'installations',
        new: 'installation',
        ...(job ? { instClient: job.clientName, instSite: job.location, instType: job.jobType } : {}),
    })}`;
    const mine = [...(requests ?? [])].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    const open = mine.find((r) => r.id === openId) ?? null;

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <DashboardHeader
                title="Certificates of Conformity"
                subtitle="Request a certificate for a commercial or industrial installation and follow its review."
            >
                <button type="button" onClick={() => { setMessage(''); setFlowOpen(true); }} disabled={!installations} className={BTN_PRIMARY}>
                    <Plus className="h-4 w-4" aria-hidden="true" />Request Certificate
                </button>
            </DashboardHeader>

            {message && <Notice tone="success" role="status">{message}</Notice>}

            <Panel
                title="Your CoC Requests"
                subtitle={requests === undefined ? 'Loading your requests' : `${mine.length} request${mine.length === 1 ? '' : 's'} linked to your account`}
            >
                {requests === undefined ? (
                    <div className="p-4"><PanelLoading label="Loading your requests" className="h-32" /></div>
                ) : mine.length === 0 ? (
                    <PanelEmpty icon={FileText}>
                        No requests yet. Record an installation, complete its checklist, then choose Request Certificate.
                    </PanelEmpty>
                ) : (
                    <ul className="divide-y divide-[#E5E0DB]">
                        {mine.map((request) => (
                            <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#1C1917]">{request.clientName}</p>
                                    <p className="mt-0.5 font-mono text-xs text-[#57534E]">{request.certificateNumber}</p>
                                    <p className="font-mono text-xs text-[#57534E]">{formatDay(request.submittedAt)}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <CocStatus request={request} />
                                    <button type="button" onClick={() => setOpenId(request.id)} className={COMPACT_BUTTON}>Details</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </Panel>

            <div className="flex flex-wrap gap-2">
                <Link href={recordHref} className={BTN_SECONDARY}>Record Installation{job ? ' For This Job' : ''}</Link>
                <Link href="/field-toolkit?tab=checklist" className={BTN_SECONDARY}>Fill In A Checklist</Link>
            </div>

            {flowOpen && installations && (
                <RequestCocFlow
                    installations={installations}
                    initialInstallationId={preselect}
                    onClose={() => setFlowOpen(false)}
                    onSubmitted={(text) => { setMessage(text); setFlowOpen(false); }}
                />
            )}
            {open && <RequestDetails request={open} onClose={() => setOpenId(null)} />}
        </div>
    );
}

export default function RequestCoCPage() {
    return (
        <Suspense fallback={<PanelLoading label="Loading certificates" className="h-40" />}>
            <CocPage />
        </Suspense>
    );
}
