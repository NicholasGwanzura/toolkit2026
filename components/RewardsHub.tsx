'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, Fuel, GraduationCap, Search, ShieldCheck, Wrench, type LucideIcon } from 'lucide-react';
import { useRewardSummary, useRewardRedemptions, createRewardRedemption, reviewRewardRedemption } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { TECHNICIAN_REWARDS, VENDOR_REWARDS } from '@/constants/rewards';
import { ConfirmModal, PointsHint, ReasonModal, RedemptionHistory, StatusChip, formatDate } from '@/components/rewards/Shared';
import type { RewardRedemption } from '@/types/index';

// A neutral icon per reward, instead of an unrelated stock photo loaded from another site.
const REWARD_ICONS: Record<string, LucideIcon> = { '1': Wrench, '2': Fuel, '3': ShieldCheck, '4': GraduationCap };

export default function RewardsHub({ adminView = false }: { adminView?: boolean }) {
  const { success, error: toastError } = useToast();
  const { data: summary } = useRewardSummary(undefined, !adminView);
  const { data: redemptions = [] } = useRewardRedemptions();
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const loadingBalance = summary === undefined;
  const currentPoints = summary?.availablePoints ?? 0;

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

  if (adminView) return <AdminRewards redemptions={redemptions} />;

  const confirming = TECHNICIAN_REWARDS.find(reward => reward.id === confirmId);

  return (
    <div className="space-y-8">
      <section className="overflow-hidden border border-[#E5E0DB] bg-[#1C1917] text-white shadow-sm">
        <div className="relative p-8">
          <div className="relative z-10 flex flex-col items-center justify-between gap-8 md:flex-row md:text-left">
            <div className="text-center md:text-left">
              <h3 className="text-2xl font-bold sm:text-3xl">Your Rewards Balance</h3>
              <p className="mt-2 text-[#A8A29E]">
                Earn points by passing exams, completing jobs, and logging responsible refrigerant handling.
              </p>
            </div>
            <div className="min-w-[180px] rounded-lg border border-white/10 bg-white/10 p-6 text-center">
              <span className="text-4xl font-bold leading-none text-[#A8A29E] sm:text-5xl" aria-live="polite">{loadingBalance ? '…' : currentPoints}</span>
              <p className="mt-2 text-xs font-semibold text-[#A8A29E]">Points Available</p>
              {summary && summary.reservedPoints > 0 && (
                <p className="mt-2 text-xs text-[#A8A29E]">{summary.reservedPoints} points are held for requests waiting for review</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-[#1C1917]">How to Earn Points</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {(summary?.breakdown ?? []).map(item => (
            <article key={item.label} className="rounded-lg border border-[#E5E0DB] bg-white p-4 shadow-sm">
              <span className="inline-block rounded bg-[#F5F5F4] px-2 py-1 text-xs font-bold text-[#44403C]">+{item.pointsEach} pts each</span>
              <p className="mt-2 text-sm font-medium text-[#44403C]">{item.label}</p>
              <p className="mt-1 text-xs text-[#78716C]">{item.count} logged · {item.totalPoints} pts earned</p>
            </article>
          ))}
        </div>
      </section>

      <RedemptionHistory redemptions={redemptions} />

      <section>
        <h2 className="mb-4 text-lg font-semibold text-[#1C1917]">Redeem Rewards</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TECHNICIAN_REWARDS.map((reward) => {
            const canRedeem = !loadingBalance && currentPoints >= reward.points;
            const Icon = REWARD_ICONS[reward.id] ?? ShieldCheck;
            return (
              <article key={reward.id} className="flex flex-col overflow-hidden border border-[#E5E0DB] bg-white transition-shadow ">
                <div className="flex h-28 items-center justify-center bg-[#F5F5F4] text-[#78716C]" aria-hidden="true">
                  <Icon className="h-10 w-10" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-semibold text-[#5A7D5A]">{reward.vendor}</span>
                  <h4 className="mt-1 leading-tight font-semibold text-[#1C1917]">{reward.title}</h4>
                  <div className="mt-3"><PointsHint available={currentPoints} cost={reward.points} loading={loadingBalance} /></div>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <div className="text-lg font-bold text-[#1C1917]">
                      {reward.points} <span className="text-xs font-medium text-[#78716C]">pts</span>
                    </div>
                    <button
                      disabled={!canRedeem || redeemingId === reward.id}
                      onClick={() => setConfirmId(reward.id)}
                      className={`inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold transition-all ${
                        canRedeem ? 'bg-[#1C1917] text-white hover:bg-[#44403C] disabled:opacity-50' : 'cursor-not-allowed bg-[#F5F5F4] text-[#A8A29E]'
                      }`}
                    >
                      {redeemingId === reward.id ? 'Requesting…' : 'Redeem'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {confirming && (
        <ConfirmModal
          title={`Redeem ${confirming.title}?`}
          body={`This uses ${confirming.points} of your ${currentPoints} points. They are held while an administrator reviews the request. If it is not approved, they come back to you.`}
          confirmLabel="Request This Reward"
          onConfirm={() => handleRedeem(confirming.id)}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </div>
  );
}

type QueueFilter = 'requested' | 'all';

function AdminRewards({ redemptions }: { redemptions: RewardRedemption[] }) {
  const { success, error: toastError } = useToast();
  const [filter, setFilter] = useState<QueueFilter>('requested');
  const [search, setSearch] = useState('');
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<RewardRedemption | null>(null);
  const [fulfilTarget, setFulfilTarget] = useState<RewardRedemption | null>(null);
  const [lookupUserId, setLookupUserId] = useState<string | null>(null);

  const counts = useMemo(() => ({
    pending: redemptions.filter(r => r.status === 'requested'),
    fulfilled: redemptions.filter(r => r.status === 'fulfilled').length,
    rejected: redemptions.filter(r => r.status === 'rejected').length,
  }), [redemptions]);
  const pendingPoints = counts.pending.reduce((sum, r) => sum + r.pointsCost, 0);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return redemptions
      .filter(r => filter === 'all' || r.status === 'requested')
      .filter(r => !q || r.userName.toLowerCase().includes(q) || r.userEmail.toLowerCase().includes(q) || r.rewardTitle.toLowerCase().includes(q));
  }, [redemptions, filter, search]);

  const review = async (redemption: RewardRedemption, action: 'approve' | 'reject', notes?: string) => {
    setReviewingId(redemption.id);
    setRejectTarget(null);
    setFulfilTarget(null);
    try {
      await reviewRewardRedemption(redemption.id, action, notes);
      success(action === 'approve' ? `Fulfilled. ${redemption.userName} has been notified.` : `Rejected. ${redemption.userName} has been notified with your reason.`);
    } catch (e) {
      toastError(e instanceof Error ? e.message : 'Failed to update redemption.');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <OverviewCard label="Waiting for Review" value={counts.pending.length} />
        <OverviewCard label="Points Held by Waiting Requests" value={pendingPoints} />
        <OverviewCard label="Fulfilled, All Time" value={counts.fulfilled} />
        <OverviewCard label="Rejected, All Time" value={counts.rejected} />
      </section>

      <section className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-[#1C1917]">Redemption Requests</h3>
            <p className="text-sm text-[#78716C]">From technicians, contractors and suppliers. The person is notified when you decide.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[#E5E0DB] text-sm" role="group" aria-label="Filter requests">
              {([['requested', 'Waiting'], ['all', 'All']] as const).map(([value, label]) => (
                <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value}
                  className={`px-3 py-1.5 font-semibold ${filter === value ? 'bg-[#1C1917] text-white' : 'bg-white text-[#57534E] hover:bg-[#FAFAF9]'}`}>
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 border border-[#E5E0DB] bg-[#FAFAF9] px-3 py-1.5 text-sm text-[#57534E]">
              <Search className="h-4 w-4" aria-hidden="true" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or reward" aria-label="Search requests" className="w-44 bg-transparent outline-none placeholder:text-[#A8A29E]" />
            </label>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#57534E]">
            {filter === 'requested' ? 'No requests are waiting for review.' : 'No requests match.'}
          </div>
        ) : (
          <ul className="space-y-3">
            {visible.map(redemption => (
              <li key={redemption.id} className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#1C1917]">
                      {redemption.rewardTitle}
                      <span className="ml-2 inline-flex rounded-full bg-[#F5F5F4] px-2 py-0.5 text-[10px] font-semibold text-[#57534E]">{redemption.userRole}</span>
                    </p>
                    <p className="text-sm text-[#78716C]">
                      {redemption.userName} · {redemption.userEmail} · {redemption.pointsCost} pts · requested {formatDate(redemption.requestedAt)}
                    </p>
                    {redemption.status !== 'requested' && (
                      <p className="mt-1 text-xs text-[#78716C]">
                        <StatusChip status={redemption.status} /> {redemption.resolvedBy ? `by ${redemption.resolvedBy}` : ''} {redemption.resolvedAt ? `on ${formatDate(redemption.resolvedAt)}` : ''}
                        {redemption.notes ? `. Reason: ${redemption.notes}` : ''}
                      </p>
                    )}
                    <button type="button" onClick={() => setLookupUserId(lookupUserId === redemption.userId ? null : redemption.userId)} className="mt-2 text-xs font-semibold text-[#B45309] underline">
                      {lookupUserId === redemption.userId ? 'Hide Earnings' : 'View Earnings'}
                    </button>
                    {lookupUserId === redemption.userId && <EarningsPanel userId={redemption.userId} />}
                  </div>
                  {redemption.status === 'requested' && (
                    <div className="flex shrink-0 gap-2">
                      <button onClick={() => setFulfilTarget(redemption)} disabled={reviewingId === redemption.id}
                        className="bg-[#5A7D5A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2F4A2F] disabled:opacity-50">Fulfil</button>
                      <button onClick={() => setRejectTarget(redemption)} disabled={reviewingId === redemption.id}
                        className="border border-[#E5E0DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#44403C] hover:bg-[#F5F5F4] disabled:opacity-50">Reject</button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-[#1C1917]">Reward Catalogue</h3>
        <p className="text-sm text-[#78716C]">What people can currently redeem.</p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <CatalogueList title="Technician and Contractor" items={TECHNICIAN_REWARDS.map(r => ({ id: r.id, title: r.title, sub: r.vendor, points: r.points }))} />
          <CatalogueList title="Supplier" items={VENDOR_REWARDS.map(r => ({ id: r.id, title: r.title, sub: r.detail, points: r.points }))} />
        </div>
      </section>

      {fulfilTarget && (
        <ConfirmModal
          title={`Fulfil ${fulfilTarget.rewardTitle}?`}
          body={`This spends ${fulfilTarget.pointsCost} of ${fulfilTarget.userName}'s points and tells them the reward is fulfilled.`}
          confirmLabel="Fulfil Reward"
          onConfirm={() => review(fulfilTarget, 'approve')}
          onCancel={() => setFulfilTarget(null)}
        />
      )}

      {rejectTarget && (
        <ReasonModal
          title={`Reject ${rejectTarget.rewardTitle}`}
          description={`${rejectTarget.userName} will be told why, and their ${rejectTarget.pointsCost} points become available again.`}
          confirmLabel="Reject Request"
          onConfirm={(reason) => review(rejectTarget, 'reject', reason)}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}

function EarningsPanel({ userId }: { userId: string }) {
  const { data, error } = useRewardSummary(userId);
  if (error) return <p className="mt-2 text-xs text-red-700">Could not load earnings: {error.message}</p>;
  if (!data) return <p className="mt-2 text-xs text-[#78716C]">Loading…</p>;
  return (
    <div className="mt-2 border border-[#E5E0DB] bg-white p-3 text-xs text-[#44403C]">
      <p className="font-semibold text-[#1C1917]">{data.totalEarned} earned · {data.reservedPoints} held or spent · {data.availablePoints} available</p>
      <ul className="mt-2 space-y-0.5">
        {data.breakdown.map(item => (
          <li key={item.label} className="flex justify-between gap-4"><span>{item.label} ({item.count})</span><span>{item.totalPoints} pts</span></li>
        ))}
      </ul>
    </div>
  );
}

function CatalogueList({ title, items }: { title: string; items: Array<{ id: string; title: string; sub: string; points: number }> }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-[#78716C]">{title}</p>
      <ul className="space-y-2">
        {items.map(item => (
          <li key={item.id} className="flex items-center justify-between gap-3 border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3">
            <div className="min-w-0"><p className="font-semibold text-[#1C1917]">{item.title}</p><p className="text-sm text-[#78716C]">{item.sub}</p></div>
            <p className="shrink-0 text-lg font-bold text-[#1C1917]">{item.points} <span className="text-xs font-medium text-[#78716C]">pts</span></p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OverviewCard({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-[#78716C]">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-[#1C1917]">{value}</p>
    </article>
  );
}
