'use client';

import { useAuth } from '@/lib/auth';
import { Notice, PanelLoading } from '@/components/dashboard/DashboardCard';
import { ReorderTracking } from '@/components/supplier/reorder/ReorderTracking';
import { VendorReorders } from '@/components/supplier/reorder/VendorReorders';

/** Suppliers place reorders here in three steps. Administrators only track them. */
export default function ReorderPage() {
    const { user: session, isLoading } = useAuth();

    if (isLoading) return <PanelLoading label="Loading reorders" className="h-40" />;
    if (session?.role === 'vendor') return <VendorReorders />;
    if (session?.role === 'org_admin') return <ReorderTracking />;
    return <Notice tone="danger" role="alert">Access restricted. This page is for suppliers and administrators only.</Notice>;
}
