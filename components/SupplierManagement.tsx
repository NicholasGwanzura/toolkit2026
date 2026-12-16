'use client';

import { Suspense, useMemo, useState } from 'react';
import { BadgeCheck, Building2, Clock3, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useSupplierApplications, recommendSupplierApplication, markSupplierApplicationUnderReview, rejectSupplierApplication, useApprovedSuppliers } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import { SupplierReviewModal } from '@/components/supplier/SupplierReviewModal';
import { waitingReason } from '@/lib/server/two-step-review';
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
    const [reviewOpen, setReviewOpen] = useState(false);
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

    const approvedSupplierList = approvedSuppliersData ?? [];
    const provinces = useMemo(() => Array.from(new Set(applications.map(application => application.province))).sort(), [applications]);
    const myApproved = approvedSupplierList.find(supplier => supplier.id === myApplications[0]?.id);

    // HEVACRAZ recommends a supplier to the National Ozone Unit, which gives the final approval.
    const markUnderReview = async (id: string) => {
        setActingStatus('under-review');
        try {
            await markSupplierApplicationUnderReview(id);
            success('Supplier application marked under review.');
        } catch (err) {
            error(err instanceof Error ? err.message : 'Could not update supplier application.');
        } finally {
            setActingStatus(null);
        }
    };

    const decide = async (id: string, decision: 'approve' | 'reject', reason: string) => {
        setActingStatus(decision === 'approve' ? 'pending-nou' : 'rejected');
        try {
            if (decision === 'approve') {
                await recommendSupplierApplication(id, reason);
                success('Supplier recommended to the National Ozone Unit.');
            } else {
                await rejectSupplierApplication(id, { applicantMessage: reason });
                success('Supplier application rejected and email notification queued.');
            }
            setReviewOpen(false);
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
                onUnderReview={() => selectedApplication && markUnderReview(selectedApplication.id)}
                onReview={() => setReviewOpen(true)}
            />

            {selectedApplication && (
                <SupplierReviewModal
                    applicationId={selectedApplication.id}
                    open={reviewOpen}
                    onClose={() => setReviewOpen(false)}
                    title={selectedApplication.tradingName || selectedApplication.companyName}
                    subtitle={`Supplier · ${selectedApplication.supplierType}`}
                    waiting={(siteVisitRecorded) => waitingReason('supplier', { siteVisitRecorded, status: selectedApplication.status, emailUnconfirmed: selectedApplication.emailUnconfirmed, hevacrazRecommendedBy: selectedApplication.hevacrazRecommendedBy, hevacrazRecommendedAt: selectedApplication.hevacrazRecommendedAt, nouReturnNote: selectedApplication.nouReturnNote })}
                    details={[
                        { label: 'Contact person', value: selectedApplication.contactName },
                        { label: 'Email', value: selectedApplication.email, mono: true },
                        { label: 'Phone', value: selectedApplication.phone, mono: true },
                        { label: 'Registration number', value: selectedApplication.registrationNumber, mono: true },
                        { label: 'Location', value: `${selectedApplication.city}, ${selectedApplication.province}` },
                        { label: 'Refrigerants supplied', value: selectedApplication.refrigerantsSupplied.join(', ') || 'None listed' },
                        ...(selectedApplication.nouReturnNote ? [{ label: 'Returned by NOU', value: selectedApplication.nouReturnNote }] : []),
                        { label: 'If you recommend', value: 'The application goes to the National Ozone Unit for final approval. The vendor account is created only when they approve.' },
                    ]}
                    checks={[
                        { id: 'company', label: 'The company registration and tax details are in order' },
                        { id: 'contact', label: 'The contact person and email look genuine' },
                        { id: 'refrigerants', label: 'The refrigerants listed fit the supplier type' },
                    ]}
                    approveLabel="Recommend to NOU"
                    busy={actingStatus !== null}
                    onDecision={(decision, reason) => decide(selectedApplication.id, decision, reason)}
                />
            )}

            <ApprovedSuppliersPanel suppliers={approvedSupplierList} />
        </div>
    );
}
