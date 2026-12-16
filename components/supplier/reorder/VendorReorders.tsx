'use client';

import { useState } from 'react';
import { PackageOpen, Plus } from 'lucide-react';
import { useReorders } from '@/lib/api';
import { DashboardHeader, Notice, Panel, PanelEmpty, PanelLoading } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY } from '@/components/supplier/styles';
import { NewReorderFlow } from './NewReorderFlow';
import { ReorderList } from './shared';

/** A supplier's own reorders: start a new one in three steps, then follow each through approval. */
export function VendorReorders() {
    const { data: reorders, error } = useReorders();
    const [flowOpen, setFlowOpen] = useState(false);
    const [message, setMessage] = useState('');

    if (error) return <Notice tone="danger" role="alert">Failed to load reorders. {error.message}</Notice>;

    const mine = [...(reorders ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <DashboardHeader
                title="Gas Reorders"
                subtitle="Each request goes through HEVACRAZ review, then NOU approval, before it is cleared."
            >
                <button type="button" onClick={() => { setMessage(''); setFlowOpen(true); }} className={BTN_PRIMARY}>
                    <Plus className="h-4 w-4" aria-hidden="true" />New Reorder
                </button>
            </DashboardHeader>

            {message && <Notice tone="success" role="status">{message}</Notice>}

            <Panel
                title="Your Reorder History"
                subtitle={reorders === undefined ? 'Loading your requests' : `${mine.length} request${mine.length === 1 ? '' : 's'} linked to your account`}
            >
                {reorders === undefined ? (
                    <div className="p-4"><PanelLoading label="Loading reorder history" className="h-32" /></div>
                ) : mine.length === 0 ? (
                    <PanelEmpty icon={PackageOpen}>No reorder requests yet. Choose New Reorder to submit your first.</PanelEmpty>
                ) : (
                    <ReorderList reorders={mine} />
                )}
            </Panel>

            {flowOpen && (
                <NewReorderFlow
                    onClose={() => setFlowOpen(false)}
                    onSubmitted={(text) => { setMessage(text); setFlowOpen(false); }}
                />
            )}
        </div>
    );
}
