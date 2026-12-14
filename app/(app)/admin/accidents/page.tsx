'use client';

import { useAuth } from '@/lib/auth';
import OccupationalAccidentSection from '@/components/OccupationalAccidentSection';

export default function AccidentsModulePage() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <div className="p-8 text-sm text-[#78716C]">Loading…</div>;
    }

    if (!user || user.role !== 'org_admin') {
        return (
            <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                Access restricted to org admins only.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-[#1C1917]">Accidents Module</h1>
                <p className="mt-1 text-[#78716C]">
                    Centralised oversight of all occupational accidents logged across the network.
                    Investigate incidents, track root causes, and export reports.
                </p>
            </div>
            <OccupationalAccidentSection isAdmin={true} />
        </div>
    );
}
