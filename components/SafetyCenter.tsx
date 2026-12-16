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
                    Safety and Incident Reports
                </h1>
                <div role="group" aria-label="Safety and Incident Reports Section" className="inline-flex h-7 self-start items-stretch border border-[#E5E0DB] bg-white">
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
                                    'inline-flex items-center gap-1.5 px-3 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309]',
                                    isActive ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:bg-[#F7F4EF]',
                                )}
                            >
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {activeTab === 'incidents' && (
                <OccupationalAccidentSection isAdmin={isAdmin} />
            )}
            {activeTab === 'hazards' && <HazardsPanel />}
        </div>
    );
}
