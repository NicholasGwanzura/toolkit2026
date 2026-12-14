'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Building2, Clock3, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useSupplierApplications, approveSupplierApplication, markSupplierApplicationUnderReview, rejectSupplierApplication, useApprovedSuppliers } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { useConfirm } from '@/components/admin/useConfirm';
import { NEAR_LIMIT_PERCENT } from '@/lib/supplier-quota';
import VendorReportingPanel from '@/components/VendorReportingPanel';
import { Notice, PanelLoading, StatTile } from '@/components/dashboard/DashboardCard';
import ApplicationsTable, { type StatusFilter } from '@/components/supplier/ApplicationsTable';
import ApplicationReview from '@/components/supplier/ApplicationReview';
import ApprovedSuppliersPanel from '@/components/supplier/ApprovedSuppliersPanel';
import VendorOverview from '@/components/supplier/VendorOverview';
import type { SupplierRegistrationStatus } from '@/types/index';

export default function SupplierManagement() {
    const { user: session } = useAuth();
    const { success, error } = useToast();
    const { data: applications = [], isLoading: applicationsLoading, error: applicationsError } = useSupplierApplications();
    const { data: approvedSuppliersData } = useApprovedSuppliers();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [provinceFilter, setProvinceFilter] = useState('all');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [actingStatus, setActingStatus] = useState<SupplierRegistrationStatus | null>(null);
    const [reviewNote, setReviewNote] = useState('');
    const [drawerOpen, setDrawerOpen] = useState(false);

    const isVendor = session?.role === 'vendor';
    const canReview = session ? ['org_admin'].includes(session.role) : false;
    const myApplications = useMemo(() => {
        if (!session) return [];
        const email = session.email.toLowerCase();
        return applications.filter(application => application.email.toLowerCase() === email);
    }, [applications, session]);

    const visibleApplications = useMemo(() => {
        const base = isVendor ? myApplications : applications;

        return base
            .filter(application => {
                const matchesSearch =
                    !search.trim() ||
                    [
                        application.companyName,
                        application.tradingName ?? '',
                        application.contactName,
                        application.registrationNumber,
                        application.city,
                        application.province,
                    ]
                        .join(' ')
                        .toLowerCase()
                        .includes(search.trim().toLowerCase());

                const matchesStatus = statusFilter === 'all' || application.status === statusFilter;
                const matchesProvince = provinceFilter === 'all' || application.province === provinceFilter;

                return matchesSearch && matchesStatus && matchesProvince;
            })
            .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    }, [applications, isVendor, myApplications, provinceFilter, search, statusFilter]);

    const selectedApplication = useMemo(
        () => visibleApplications.find(application => application.id === selectedId) ?? null,
        [selectedId, visibleApplications]
    );

    useEffect(() => {
        setReviewNote('');
    }, [selectedApplication?.id]);

    const approvedSupplierList = approvedSuppliersData ?? [];
    const provinces = useMemo(() => Array.from(new Set(applications.map(application => application.province))).sort(), [applications]);
    const myApproved = approvedSupplierList.find(supplier => supplier.id === myApplications[0]?.id);

    const { confirm, dialog: confirmDialog } = useConfirm();

    const confirmApproval = async (application: { id: string; companyName: string }) => {
        const ok = await confirm({
            title: 'Approve This Supplier?',
            description: `${application.companyName} will be listed as an approved supplier and their vendor account will be updated.`,
            confirmLabel: 'Approve Supplier',
        });
        if (ok) await updateStatus(application.id, 'approved');
    };

    const updateStatus = async (id: string, status: SupplierRegistrationStatus) => {
        if (status === 'rejected' && !reviewNote.trim()) {
            error('Add a rejection note before rejecting this supplier application.');
            return;
        }
        setActingStatus(status);
        try {
            if (status === 'under-review') {
                await markSupplierApplicationUnderReview(id);
                success('Supplier application marked under review.');
            } else if (status === 'approved') {
                await approveSupplierApplication(id);
                success('Supplier application approved and vendor account updated.');
            } else if (status === 'rejected') {
                await rejectSupplierApplication(id, { applicantMessage: reviewNote.trim() || undefined });
                success('Supplier application rejected and email notification queued.');
            }
            setReviewNote('');
        } catch (err) {
            error(err instanceof Error ? err.message : 'Could not update supplier application.');
        } finally {
            setActingStatus(null);
        }
    };

    const handleSelect = (id: string) => {
        setSelectedId(id);
        setDrawerOpen(true);
    };

    if (isVendor && session) {
        return (
            <div className="space-y-6">
                <VendorOverview
                    application={myApplications[0]}
                    approved={myApproved}
                    loading={applicationsLoading}
                    error={Boolean(applicationsError)}
                    email={session.email}
                />
                <div id="ledger" className="scroll-mt-6">
                    <Suspense fallback={<PanelLoading label="Loading the ledger" className="h-40" />}>
                        <VendorReportingPanel session={session} application={myApplications[0]} />
                    </Suspense>
                </div>
            </div>
        );
    }

    if (!canReview) {
        return (
            <Notice tone="info" icon={ShieldCheck}>
                This is a read-only supplier registry. Your role can view approved supplier references but cannot change application status. Use the supplier registration flow to submit a new company profile.
            </Notice>
        );
    }

    const pendingCount = applications.filter(application => application.status === 'submitted' || application.status === 'under-review').length;
    const quotaAlerts = approvedSupplierList.filter(supplier => supplier.quotaStatus === 'near-limit' || supplier.quotaStatus === 'exceeded').length;

    return (
        <div className="space-y-6">
            {confirmDialog}

            <section aria-label="Supplier figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile label="Applications" value={applications.length} note="All supplier records" icon={Building2} />
                <StatTile label="Pending Review" value={pendingCount} note="Waiting on compliance review" icon={Clock3} attention={pendingCount > 0} />
                <StatTile label="Approved Suppliers" value={approvedSupplierList.length} note="In the approved supplier registry" icon={BadgeCheck} />
                <StatTile label="Quota Alerts" value={quotaAlerts} note={`Suppliers at ${NEAR_LIMIT_PERCENT}% of their annual quota or over`} icon={ShieldAlert} attention={quotaAlerts > 0} />
            </section>

            <ApplicationsTable
                applications={visibleApplications}
                provinces={provinces}
                loading={applicationsLoading}
                error={Boolean(applicationsError)}
                search={search}
                onSearch={setSearch}
                statusFilter={statusFilter}
                onStatusFilter={setStatusFilter}
                provinceFilter={provinceFilter}
                onProvinceFilter={setProvinceFilter}
                selectedId={selectedApplication?.id ?? null}
                onSelect={handleSelect}
            />

            <ApplicationReview
                application={selectedApplication}
                open={drawerOpen && selectedApplication !== null}
                onClose={() => setDrawerOpen(false)}
                canReview={canReview}
                actingStatus={actingStatus}
                reviewNote={reviewNote}
                onReviewNote={setReviewNote}
                onUnderReview={() => selectedApplication && updateStatus(selectedApplication.id, 'under-review')}
                onApprove={() => selectedApplication && confirmApproval(selectedApplication)}
                onReject={() => selectedApplication && updateStatus(selectedApplication.id, 'rejected')}
            />

            <ApprovedSuppliersPanel suppliers={approvedSupplierList} />
        </div>
    );
}
