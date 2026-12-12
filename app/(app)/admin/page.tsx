'use client';

import Link from 'next/link';
import { ArrowRight, UserPlus } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import ComplianceDashboard from '@/components/ComplianceDashboard';
import { DashboardHeader, FOCUS_RING } from '@/components/dashboard/DashboardCard';

export default function AdminPage() {
    const { user: session, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div role="status" aria-label="Loading" className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#B45309]"></div>
            </div>
        );
    }

    if (!session) return null;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Compliance Report"
                subtitle="National compliance figures for the selected period. Operational queues live on the Admin Dashboard."
            >
                <Link
                    href="/dashboard"
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#E5E0DB] bg-white px-4 text-sm font-semibold text-[#1C1917] transition-colors hover:border-[#1C1917] ${FOCUS_RING}`}
                >
                    Admin Dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                    href="/admin/invites"
                    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#92400E] ${FOCUS_RING}`}
                >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    Invite Users
                </Link>
            </DashboardHeader>
            <ComplianceDashboard />
        </div>
    );
}
