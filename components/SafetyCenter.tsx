'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, ClipboardList, ShieldAlert, ShieldCheck } from 'lucide-react';
import OccupationalAccidentSection from '@/components/OccupationalAccidentSection';
import HazardsPanel from '@/components/safety/HazardsPanel';
import { useClientSession } from '@/lib/useClientSession';
import { cn } from '@/lib/utils';

type SafetyTab = 'incidents' | 'hazards';

const TABS: Array<{
    id: SafetyTab;
    label: string;
    description: string;
    icon: typeof ShieldCheck;
}> = [
    {
        id: 'incidents',
        label: 'Incidents',
        description: 'Report accidents, capture investigations, and track corrective actions.',
        icon: ClipboardList,
    },
    {
        id: 'hazards',
        label: 'Hazards',
        description: 'ASHRAE hazard checklist, refrigerant controls, and safety learning.',
        icon: ShieldAlert,
    },
];

function getTab(value: string | null): SafetyTab {
    return value === 'hazards' ? 'hazards' : 'incidents';
}

export default function SafetyCenter() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const session = useClientSession();
    const activeTab = getTab(searchParams.get('tab'));
    const isAdmin = session?.role === 'org_admin';

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="flex items-center gap-2 text-2xl font-bold text-[#1C1917]">
                    <AlertTriangle className="h-5 w-5 text-red-700" aria-hidden="true" />
                    Safety Center
                </h1>
                <div className="flex gap-2">
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                aria-pressed={isActive}
                                title={tab.description}
                                onClick={() => router.push(`/safety-center?tab=${tab.id}`)}
                                className={cn(
                                    'inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold text-[#1C1917] transition focus:outline-none focus:ring-2 focus:ring-red-300',
                                    isActive ? 'border-red-300 bg-red-50' : 'border-[#E5E0DB] bg-white hover:bg-[#FAFAF9]',
                                )}
                            >
                                <Icon className="h-4 w-4" aria-hidden="true" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {activeTab === 'incidents' && (
                <div className="rounded-2xl border border-[#E5E0DB] bg-white p-4 shadow-sm">
                    <OccupationalAccidentSection isAdmin={isAdmin} />
                </div>
            )}
            {activeTab === 'hazards' && <HazardsPanel />}
        </div>
    );
}
