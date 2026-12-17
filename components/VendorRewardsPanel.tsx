'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, FileBadge2, Gift, ShieldCheck } from 'lucide-react';
import { useSupplierComplianceApplications, useRewardSummary, useRewardRedemptions, createRewardRedemption } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { VENDOR_REWARDS } from '@/constants/rewards';
import { ConfirmModal, PointsHint, RedemptionHistory } from '@/components/rewards/Shared';
import type { UserSession } from '@/lib/auth';
import { DashboardHeader, Panel, PanelEmpty, StatTile, StatusPill, type PillTone } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';

const CERTIFICATE_TYPE_LABELS = {
    'distribution-compliance': 'Distribution compliance',
    'nou-reporting': 'NOU reporting',
    'traceability-audit': 'Traceability audit',
} as const;

function formatDate(value: string) {
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(value));
}

export default function VendorRewardsPanel({ session }: { session: UserSession }) {
    const { success, error: toastError } = useToast();
    const { data: allComplianceApplications = [] } = useSupplierComplianceApplications();
    const { data: summary } = useRewardSummary();
    const { data: redemptions = [] } = useRewardRedemptions();
    const [redeemingId, setRedeemingId] = useState<string | null>(null);
    const [confirmId, setConfirmId] = useState<string | null>(null);

    const supplierComplianceApplications = useMemo(() => {
        return allComplianceApplications.filter(entry => entry.supplierEmail === session.email);
    }, [allComplianceApplications, session.email]);

    const loadingBalance = summary === undefined;
    const availablePoints = summary?.availablePoints ?? 0;
    const confirming = VENDOR_REWARDS.find(reward => reward.id === confirmId);

    const handleRedeem = async (rewardId: string) => {
        setConfirmId(null);
        setRedeemingId(rewardId);
        try {
            await createRewardRedemption(rewardId);
            success('Redemption requested. An administrator will review it, and you will be notified.');
        } catch (e) {
            toastError(e instanceof Error ? e.message : 'Failed to submit redemption request.');
        } finally {
            setRedeemingId(null);
        }
    };

    const COMPLIANCE_TONE: Record<string, PillTone> = { approved: 'ok', rejected: 'danger' };

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Compliance Rewards"
                subtitle="Earn points for filing sales to the NOU, sharing compliant delivery records with registered technicians and completing supplier compliance applications."
            />

            <section aria-label="Rewards figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile
                    label="Available Points"
                    value={loadingBalance ? '…' : availablePoints}
                    note={summary && summary.reservedPoints > 0 ? `${summary.reservedPoints} points held for requests waiting for review` : 'Ready to redeem'}
                    icon={Award}
                />
                {(summary?.breakdown ?? []).map(item => (
                    <StatTile
                        key={item.label}
                        label={item.label}
                        value={item.count}
                        note={`${item.pointsEach} pts each · ${item.totalPoints} pts earned`}
                        icon={item.label.startsWith('Compliant') ? ShieldCheck : item.label.startsWith('Approved') ? CheckCircle2 : FileBadge2}
                    />
                ))}
            </section>

            <RedemptionHistory redemptions={redemptions} />

            <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
                <Panel id="vendor-rewards" title="Available Vendor Rewards" subtitle="Rewards unlocked by compliant supply-chain behaviour">
                    <ul className="divide-y divide-[#E5E0DB]">
                        {VENDOR_REWARDS.map((reward) => {
                            const canRedeem = !loadingBalance && availablePoints >= reward.points;
                            return (
                                <li key={reward.id} className="p-5 sm:px-6">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-[#1C1917]">{reward.title}</p>
                                            <p className="mt-1 text-sm text-[#57534E]">{reward.detail}</p>
                                        </div>
                                        <p className="shrink-0 text-right text-xl font-bold tabular-nums text-[#1C1917]">{reward.points}<span className="block text-xs font-normal text-[#57534E]">points</span></p>
                                    </div>
                                    <div className="mt-3"><PointsHint available={availablePoints} cost={reward.points} loading={loadingBalance} /></div>
                                    <button
                                        type="button"
                                        disabled={!canRedeem || redeemingId === reward.id}
                                        onClick={() => setConfirmId(reward.id)}
                                        className={`${BTN_PRIMARY} mt-3`}
                                    >
                                        <Gift className="h-4 w-4" aria-hidden="true" />
                                        {redeemingId === reward.id ? 'Requesting…' : 'Redeem'}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </Panel>

                <Panel id="compliance-milestones" title="Compliance Milestones" subtitle="Recent filings and certificate requests tied to your supplier account">
                    {supplierComplianceApplications.length === 0 ? (
                        <PanelEmpty icon={FileBadge2}>No supplier certificate applications yet. Submit one from the compliance module to start earning certificate rewards.</PanelEmpty>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[420px] text-left text-sm">
                                <thead className="border-b border-[#E5E0DB] bg-[#FAFAF9] text-xs font-semibold text-[#57534E]">
                                    <tr>
                                        <th scope="col" className="px-5 py-3">Certificate</th>
                                        <th scope="col" className="px-3 py-3">Coverage</th>
                                        <th scope="col" className="px-5 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E0DB]">
                                    {supplierComplianceApplications.slice(0, 3).map((application) => (
                                        <tr key={application.id}>
                                            <td className="px-5 py-3">
                                                <p className="font-semibold text-[#1C1917]">{CERTIFICATE_TYPE_LABELS[application.certificateType]}</p>
                                                <p className="text-xs text-[#57534E]">Submitted {formatDate(application.submittedAt)}</p>
                                            </td>
                                            <td className="px-3 py-3 text-[#44403C]">{application.monthCoverage}</td>
                                            <td className="px-5 py-3">
                                                <StatusPill tone={COMPLIANCE_TONE[application.status] ?? 'neutral'}>
                                                    {application.status.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase())}
                                                </StatusPill>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="border-t border-[#E5E0DB] p-4 sm:px-6">
                        <Link href="/supplier-compliance" className={BTN_SECONDARY}>Open Compliance Module</Link>
                    </div>
                </Panel>
            </section>

            {confirming && (
                <ConfirmModal
                    title={`Redeem ${confirming.title}?`}
                    body={`This uses ${confirming.points} of your ${availablePoints} points. They are held while an administrator reviews the request. If it is not approved, they come back to you.`}
                    confirmLabel="Request This Reward"
                    onConfirm={() => handleRedeem(confirming.id)}
                    onCancel={() => setConfirmId(null)}
                />
            )}
        </div>
    );
}
