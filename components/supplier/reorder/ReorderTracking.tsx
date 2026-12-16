'use client';

import { useMemo, useState } from 'react';
import { PackageOpen } from 'lucide-react';
import { useReorders } from '@/lib/api';
import type { ReorderStatus } from '@/lib/platformStore';
import { DashboardHeader, Notice, Panel, PanelEmpty, PanelLoading } from '@/components/dashboard/DashboardCard';
import { SearchInput } from '@/components/ui/Field';
import { Pager } from '@/components/ui/Pager';
import { cn } from '@/lib/utils';
import { ReorderList, STATUS_LABEL } from './shared';

const PAGE_SIZE = 10;
const STATUSES: ReorderStatus[] = ['pending_hevacraz', 'pending_nou', 'approved', 'rejected'];

/** Administrators track reorders here. Reorders are created by suppliers and cleared in Reorder Approvals. */
export function ReorderTracking() {
    const { data: reorders, error } = useReorders();
    const [filter, setFilter] = useState<ReorderStatus | null>(null);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    const counts = useMemo(() => {
        const result: Record<ReorderStatus, number> = { pending_hevacraz: 0, pending_nou: 0, approved: 0, rejected: 0 };
        for (const r of reorders ?? []) result[r.status] += 1;
        return result;
    }, [reorders]);

    const visible = useMemo(() => {
        const term = search.trim().toLowerCase();
        return [...(reorders ?? [])]
            .filter((r) => !filter || r.status === filter)
            .filter((r) => !term || `${r.vendorName} ${r.gasType}`.toLowerCase().includes(term))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, [reorders, filter, search]);

    if (error) return <Notice tone="danger" role="alert">Failed to load reorders. {error.message}</Notice>;

    const lastPage = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
    const current = Math.min(page, lastPage);
    const rows = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <DashboardHeader
                title="Reorder Tracking"
                subtitle="Every supplier reorder and the stage it has reached. Suppliers submit them; review happens in Reorder Approvals."
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Filter by status">
                {STATUSES.map((status) => {
                    const active = filter === status;
                    return (
                        <button
                            key={status}
                            type="button"
                            aria-pressed={active}
                            onClick={() => { setFilter(active ? null : status); setPage(1); }}
                            className={cn(
                                'border bg-white p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2',
                                active ? 'border-[#1C1917]' : 'border-[#E5E0DB] hover:border-[#1C1917]',
                            )}
                        >
                            <span className="block text-xs font-medium text-[#57534E]">{STATUS_LABEL[status]}</span>
                            <span className="mt-1 block font-mono text-2xl font-semibold text-[#1C1917]">{reorders ? counts[status] : '—'}</span>
                        </button>
                    );
                })}
            </div>

            <Panel
                title="All Reorders"
                subtitle={reorders === undefined ? 'Loading reorders' : `${visible.length} of ${reorders.length} reorder${reorders.length === 1 ? '' : 's'}${filter ? `, ${STATUS_LABEL[filter]}` : ''}`}
            >
                <div className="border-b border-[#E5E0DB] p-4">
                    <SearchInput
                        value={search}
                        onChange={(value) => { setSearch(value); setPage(1); }}
                        label="Search reorders"
                        placeholder="Search by supplier or gas"
                    />
                </div>
                {reorders === undefined ? (
                    <div className="p-4"><PanelLoading label="Loading reorders" className="h-32" /></div>
                ) : visible.length === 0 ? (
                    <PanelEmpty icon={PackageOpen}>{reorders.length === 0 ? 'No reorders have been submitted yet.' : 'No reorders match this filter.'}</PanelEmpty>
                ) : (
                    <>
                        <ReorderList reorders={rows} showSupplier admin />
                        <Pager page={current} pageSize={PAGE_SIZE} total={visible.length} onPage={setPage} />
                    </>
                )}
            </Panel>
        </div>
    );
}
