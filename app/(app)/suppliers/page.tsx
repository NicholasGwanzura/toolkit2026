'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, UserCheck } from 'lucide-react';
import SupplierManagement from '@/components/SupplierManagement';
import { DashboardHeader, PanelLoading } from '@/components/dashboard/DashboardCard';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/supplier/styles';
import { useAuth } from '@/lib/auth';

export default function SuppliersPage() {
    const router = useRouter();
    const { user: session, isLoading } = useAuth();
    const isVendor = session?.role === 'vendor';
    const isAdmin = session?.role === 'org_admin';

    if (isLoading) {
        return <PanelLoading label="Loading suppliers" className="h-40" />;
    }

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={isVendor ? 'Supply Reporting' : 'Supplier Management'}
                subtitle={isVendor
                    ? 'Track refrigerant purchases, sales to clients and the reports you still need to file to the NOU.'
                    : 'Review supplier applications, see approved partners and keep supply-chain records aligned.'}
            >
                {isVendor && (
                    <>
                        <Link href="/suppliers/verify-buyer" className={BTN_SECONDARY}>
                            <UserCheck className="h-4 w-4" aria-hidden="true" />
                            Verify Buyer
                        </Link>
                        <button type="button" onClick={() => router.push('/suppliers?logSale=1')} className={BTN_PRIMARY}>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            Log a Sale
                        </button>
                    </>
                )}
                {isAdmin && (
                    <>
                        <Link href="/nou-dashboard" className={BTN_SECONDARY}>
                            View NOU Dashboard
                        </Link>
                        <Link href="/admin/suppliers/add" className={BTN_PRIMARY}>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            Invite Supplier
                        </Link>
                    </>
                )}
            </DashboardHeader>

            <SupplierManagement />
        </div>
    );
}
