'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import {
    useReorders,
    usePlannerJobs,
    useGasLogs,
    useCocRequests,
    useSupplierComplianceApplications,
    useSupplierLedger,
    useSupplierApplications,
    useCourses,
    useExamSubmissions,
    useTrainingSessions,
    useCertificateRequests,
    useAdminDashboardSummary,
    useAdminActionQueue,
    useAuditLogPage,
    useEnrollments,
    useCourseProgress,
    useMyStanding,
    useTrainerCourseStats,
    useVerifications,
} from '@/lib/api';
import {
    adminCards,
    combineStates,
    maskCards,
    studentCards,
    technicianCards,
    trainerCards,
    vendorCards,
    type AdminSummary,
    type StatCard,
} from '@/lib/dashboard-stats';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import {
    Award,
    Gift,
    Users,
    ShieldAlert,
    AlertTriangle,
    Droplets,
    BookOpen,
    Package,
    ShieldCheck,
    Factory,
    ChevronDown,
} from 'lucide-react';
import Link from 'next/link';
import type { RefrigerantLog } from '@/types/index';
import { rangeMsFor, type SimpleDateRange } from '@/lib/dateRange';
import { Drilldown } from '@/components/ui/Drilldown';
import { ActionTile, DashboardHeader, FOCUS_RING, Notice, Panel, StatTile } from '@/components/dashboard/DashboardCard';
import { RecentActivityPanel, ReviewQueuePanel, SystemHealthButton } from '@/components/dashboard/AdminPanels';
import { AvailableCoursesPanel, CocRequestsPanel, GradingQueuePanel, RefrigerantActivityPanel, TrainerCoursesPanel, TrainingSessionsPanel, UpcomingJobsPanel } from '@/components/dashboard/RolePanels';
import DashboardEventsCalendar from '@/components/dashboard/DashboardEventsCalendar';
import { DigitalToolkitLauncher } from '@/components/dashboard/DigitalToolkitLauncher';
import { AdminQuickAccess } from '@/components/dashboard/AdminQuickAccess';
import { isFieldWorkerRole } from '@/lib/field-worker';
import { gettingStartedChecklist } from '@/lib/membership-status';
import { monthlyComplianceStatus } from '@/lib/dashboard-stats';
import { quotaUsage } from '@/lib/supplier-quota';
import { vendorApplicationInfo, vendorAttention } from '@/lib/vendor-status';
import {
    ContractorOnboardingBanner,
    GettingStartedChecklist,
    MonthlyCompliancePrompt,
    MyCoursesPanel,
    ReadyForCertificatePanel,
    RecentBuyerChecksPanel,
    StandingPanel,
    VendorAttentionPanel,
    VendorCompliancePanel,
    VendorQuotaPanel,
    VendorReordersPanel,
    type LearnerCourse,
} from '@/components/dashboard/DashboardPanels';

const EMPTY_ADMIN_SUMMARY: AdminSummary = {
    technicians: { total: 0, active: 0 },
    regionsWithTechnicians: 0,
    reorders: { pendingReviews: 0, volumeKgInPeriod: 0 },
};

/** Cards that count work waiting on someone: shown in amber when the number is above zero. */
const ATTENTION_CARDS = new Set(['Pending CoCs', 'Pending Reorders', 'Needs Your Attention', 'Pending Grading', 'Certificate Requests', 'Awaiting Grading']);

type QuickAction = { href: string; title: string; detail: string; icon: typeof Users };

const VENDOR_ACTIONS: QuickAction[] = [
    { href: '/suppliers/reorder', title: 'Reorder Gas', detail: 'Submit a new refrigerant reorder', icon: Package },
    { href: '/supplier-compliance', title: 'Compliance', detail: 'Distribution and NOU reporting certificates', icon: ShieldCheck },
    { href: '/suppliers', title: 'Record a Sale', detail: 'Log a sale or purchase in your ledger', icon: Factory },
    { href: '/suppliers/verify-buyer', title: 'Verify Buyer', detail: 'Confirm technician registration before sale', icon: Users },
    { href: '/rewards', title: 'Rewards', detail: 'Vendor rewards and coverage', icon: Gift },
];
const TRAINER_ACTIONS: QuickAction[] = [
    { href: '/learn/manage', title: 'Manage Courses', detail: 'Author and submit courses for approval', icon: BookOpen },
    { href: '/technician-registry', title: 'Technician Registry', detail: 'Look up registered technicians', icon: Users },
    { href: '/certifications', title: 'Certificate Requests', detail: 'Submit exam results for admin approval', icon: Award },
    { href: '/whatgas', title: 'WhatGas Registry', detail: 'Refrigerant reference for course content', icon: Droplets },
    { href: '/resources', title: 'Resources', detail: 'Standards and references behind the toolkit', icon: BookOpen },
];
const STUDENT_ACTIONS: QuickAction[] = [
    { href: '/learn', title: 'My Learning', detail: 'Enrolled courses and exams', icon: BookOpen },
    { href: '/certifications', title: 'Certifications', detail: 'View issued certificates', icon: Award },
    { href: '/whatgas', title: 'WhatGas Registry', detail: 'Refrigerant reference lookup', icon: Droplets },
    { href: '/safety-center', title: 'Safety Center', detail: 'Guidance and safety resources', icon: ShieldAlert },
];

export default function DashboardPage() {
    const { user: session, isLoading } = useAuth();
    const router = useRouter();
    const [dateRange, setDateRange] = useState('month');
    const [regionFilter, setRegionFilter] = useState('all');
    const [nowMs, setNowMs] = useState(0);

    useEffect(() => {
        const initialTick = window.setTimeout(() => setNowMs(Date.now()), 0);
        const interval = window.setInterval(() => setNowMs(Date.now()), 60_000);
        return () => {
            window.clearTimeout(initialTick);
            window.clearInterval(interval);
        };
    }, []);
    const isAdmin = session?.role === 'org_admin';
    const isTechnician = isFieldWorkerRole(session?.role);
    const isVendor = session?.role === 'vendor';
    const isTrainerOrLecturer = session?.role === 'trainer' || session?.role === 'lecturer';
    const isStudent = session?.role === 'student';

    const periodRange = dateRange as SimpleDateRange;
    // Refrigerant logs are fetched from the start of the chosen period, rounded to the hour so the
    // request stays the same between minute ticks.
    const logsFrom = nowMs > 0 ? new Date(Math.floor((nowMs - rangeMsFor(periodRange)) / 3_600_000) * 3_600_000).toISOString() : undefined;

    const summaryQ = useAdminDashboardSummary(dateRange, regionFilter, isAdmin);
    const queueQ = useAdminActionQueue(isAdmin);
    const activityQ = useAuditLogPage({}, isAdmin);
    const jobsQ = usePlannerJobs(isTechnician);
    const gasLogsQ = useGasLogs(logsFrom, undefined, 1000, isTechnician && nowMs > 0);
    const cocQ = useCocRequests(isTechnician);
    const reordersQ = useReorders(isVendor);
    const complianceQ = useSupplierComplianceApplications(isVendor);
    const ledgerQ = useSupplierLedger(undefined, isVendor);
    const coursesQ = useCourses(isTrainerOrLecturer || isStudent);
    const submissionsQ = useExamSubmissions(isTrainerOrLecturer || isStudent);
    const sessionsQ = useTrainingSessions(isTrainerOrLecturer);
    const certRequestsQ = useCertificateRequests(isTrainerOrLecturer);
    const enrollmentsQ = useEnrollments(isStudent);
    const progressQ = useCourseProgress(isStudent);
    const standingQ = useMyStanding(isTechnician);
    const trainerStatsQ = useTrainerCourseStats(isTrainerOrLecturer);
    const verificationsQ = useVerifications(isVendor);
    const applicationsQ = useSupplierApplications(isVendor);

    const plannerJobs = jobsQ.data ?? [];
    const cocRequests = cocQ.data ?? [];
    const reorders = reordersQ.data ?? [];
    const complianceApps = complianceQ.data ?? [];
    const vendorLedger = ledgerQ.data ?? [];
    const managedCourses = coursesQ.data ?? [];
    const examSubmissions = submissionsQ.data ?? [];
    const trainingSessions = (sessionsQ.data ?? []).filter((entry) => entry.trainerEmail === session?.email);
    const certRequests = certRequestsQ.data ?? [];

    // Derive refrigerant logs from Gas Logs API (DB-backed) rather than localStorage
    const refrigerantLogs = useMemo(() => (gasLogsQ.data ?? []) as RefrigerantLog[], [gasLogsQ.data]);

    // Which data sources each role's cards depend on, so a failure shows as a failure and not a zero.
    const cardSources = isAdmin ? [summaryQ]
        : isVendor ? [reordersQ, complianceQ, ledgerQ]
        : isTrainerOrLecturer ? [coursesQ, submissionsQ, certRequestsQ]
        : isStudent ? [coursesQ, submissionsQ, enrollmentsQ]
        : [jobsQ, cocQ, gasLogsQ];
    const cardState = combineStates(cardSources);
    const failedSources = [
        [summaryQ, 'registry summary'], [queueQ, 'the review queue'], [activityQ, 'recent activity'], [jobsQ, 'planner jobs'], [gasLogsQ, 'refrigerant logs'],
        [cocQ, 'CoC requests'], [reordersQ, 'reorders'], [complianceQ, 'compliance certificates'], [ledgerQ, 'the ledger'],
        [coursesQ, 'courses'], [submissionsQ, 'exam submissions'], [sessionsQ, 'training sessions'],
        [applicationsQ, 'your supplier application'], [certRequestsQ, 'certificate requests'], [enrollmentsQ, 'enrolments'], [progressQ, 'course progress'],
    ].filter(([query]) => (query as { error?: unknown }).error).map(([, name]) => name as string);

    const statsNow = nowMs || 0;
    const statCards: StatCard[] = maskCards(
        isAdmin ? adminCards(summaryQ.data ?? EMPTY_ADMIN_SUMMARY, periodRange, regionFilter)
        : isVendor ? vendorCards({ reorders, complianceApps, ledger: vendorLedger, range: periodRange, now: statsNow })
        : isTrainerOrLecturer ? trainerCards({ courses: managedCourses, submissions: examSubmissions, certRequests })
        : isStudent ? studentCards({ courses: managedCourses, enrolledCourseIds: (enrollmentsQ.data ?? []).map((e) => e.courseId), submissions: examSubmissions })
        : technicianCards({ jobs: plannerJobs, cocRequests, gasLogs: refrigerantLogs, range: periodRange, now: statsNow }),
        // Until the clock has ticked once, "now" is unknown, so show loading rather than wrong numbers.
        nowMs === 0 && cardState === 'ready' ? 'loading' : cardState,
    );

    // NOU officers have no toolkit dashboard: their home is the NOU Dashboard.
    const isNouOfficer = session?.role === 'nou_officer';
    useEffect(() => {
        if (isNouOfficer) router.replace('/nou-dashboard');
    }, [isNouOfficer, router]);

    if (isLoading || isNouOfficer) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div role="status" aria-label="Loading" className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#B45309]"></div>
            </div>
        );
    }

    if (!session) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                <p className="text-[#57534E]">Please log in to view the dashboard</p>
                <a
                    href="/login"
                    className={`inline-flex min-h-11 items-center rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E] ${FOCUS_RING}`}
                >
                    Go to Login
                </a>
            </div>
        );
    }

    // Technician-specific derived data
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const scheduledJobs = plannerJobs
        .filter(job => job.status === 'scheduled' && new Date(job.scheduledDate) >= today)
        .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
        .slice(0, 4);
    const recentLogs = [...refrigerantLogs]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 5);

    const recentCocRequests = [...cocRequests]
        .sort((x, y) => new Date(y.submittedAt).getTime() - new Date(x.submittedAt).getTime())
        .slice(0, 5);
    const cocAwaiting = cocRequests.filter((coc) => coc.status === 'submitted').length;
    const cocApproved = cocRequests.filter((coc) => coc.status === 'approved').length;
    const learnerCourses: LearnerCourse[] = managedCourses
        .filter((course) => course.status === 'approved')
        .map((course) => ({
            id: course.id,
            title: course.title,
            moduleCount: course.modules.length,
            completedModules: progressQ.data?.find((entry) => entry.courseId === course.id)?.completedModules.length ?? 0,
            enrolled: (enrollmentsQ.data ?? []).some((entry) => entry.courseId === course.id),
            submissions: examSubmissions.filter((submission) => submission.courseId === course.id),
        }));
    const enrolledIds = new Set((enrollmentsQ.data ?? []).map((entry) => entry.courseId));
    const availableCourses = managedCourses.filter((course) => course.status === 'approved' && !enrolledIds.has(course.id));
    const checklist = gettingStartedChecklist({
        jobs: plannerJobs.length,
        gasLogs: refrigerantLogs.length,
        cocRequests: cocRequests.length,
        hasMembership: Boolean(standingQ.data?.membership || standingQ.data?.technician),
        isContractor: session.role === 'contractor',
    });
    const monthly = monthlyComplianceStatus(complianceApps, statsNow);
    const supplierApplications = applicationsQ.data ?? [];
    const vendorApplication = vendorApplicationInfo(supplierApplications);
    const approvedSupplier = supplierApplications.find((a) => a.status === 'approved');
    const vendorQuota = quotaUsage({ sales: vendorLedger.filter((entry) => entry.direction === 'sale'), quotaKg: approvedSupplier?.importQuotaKg, now: statsNow });
    const vendorAttentionItems = vendorAttention({
        application: vendorApplication, quota: vendorQuota, reorders, monthlyComplianceSubmitted: monthly.submitted,
        monthLabel: monthly.month, now: statsNow,
    });
    const recentBuyerChecks = (verificationsQ.data ?? [])
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5);
    const pendingSubmissions = examSubmissions.filter((s) => s.status === 'pending');

    const quickActions = isVendor ? VENDOR_ACTIONS
        : isTrainerOrLecturer ? TRAINER_ACTIONS
        : STUDENT_ACTIONS;

    // The queue panel appears only when something is pending (or while it is still loading).
    const hasQueue = !queueQ.data || queueQ.data.items.length > 0;

    const showStanding = isTechnician && (session.role !== 'contractor' || standingQ.data?.technician || standingQ.data?.membership);

    const quickActionsPanel = !isTechnician && !isAdmin && (
        <Panel id="quick-actions" title="Quick Actions">
            <div className={`grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 ${quickActions.length >= 5 ? 'lg:grid-cols-3 xl:grid-cols-5' : 'lg:grid-cols-4'}`}>
                {quickActions.map((action) => <ActionTile key={action.href} {...action} />)}
            </div>
        </Panel>
    );

    const periodToggle = (
        <div role="group" aria-label="Reporting period" className="inline-flex items-center gap-0.5  border border-[#E5E0DB] bg-white p-0.5">
            {(['today', 'week', 'month'] as const).map((range) => (
                <button
                    key={range}
                    type="button"
                    aria-pressed={dateRange === range}
                    onClick={() => setDateRange(range)}
                    className={`min-h-9  px-3.5 text-sm font-medium transition-colors ${FOCUS_RING} ${
                        dateRange === range ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:bg-[#F5F5F4]'
                    }`}
                >
                    {range === 'today' ? 'Today' : range === 'week' ? 'This Week' : 'This Month'}
                </button>
            ))}
        </div>
    );

    const regionSelect = (
        <div className="relative inline-flex">
            <label htmlFor="region-filter" className="sr-only">Region</label>
            <select
                id="region-filter"
                value={regionFilter}
                onChange={(event) => setRegionFilter(event.target.value)}
                className={`h-10 cursor-pointer appearance-none  border border-[#E5E0DB] bg-white pl-4 pr-9 text-sm font-medium text-[#1C1917] hover:bg-[#F5F5F4] ${FOCUS_RING}`}
            >
                <option value="all">All Regions</option>
                {ZIMBABWE_PROVINCES.map((province) => (
                    <option key={province.id} value={province.name}>{province.name}</option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" aria-hidden="true" />
        </div>
    );

    return (
        <div className="space-y-6">
            {isAdmin ? (
                <div className="space-y-2">
                    <h1 className="text-2xl font-semibold text-[#1C1917]">Admin Dashboard</h1>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <p className="font-mono text-sm text-[#57534E]">{nowMs > 0 ? new Date(nowMs).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '\u00a0'}</p>
                        {periodToggle}
                        {regionSelect}
                        <SystemHealthButton problems={queueQ.data?.email?.problems} loading={queueQ.isLoading && !queueQ.error} />
                    </div>
                </div>
            ) : (
                <DashboardHeader title="My Dashboard" subtitle={`Welcome back, ${session.name}`}>
                    {isTechnician && (
                        <Link href="/field-toolkit?tab=register" className={`inline-flex min-h-11 items-center rounded-lg bg-[#1C1917] px-5 text-sm font-semibold text-white hover:bg-[#292524] ${FOCUS_RING}`}>
                            Log Gas
                        </Link>
                    )}
                    {isTechnician && (
                        <Link href="/field-operations?tab=planner" className={`inline-flex min-h-11 items-center rounded-lg border border-[#E5E0DB] bg-white px-5 text-sm font-semibold text-[#1C1917] hover:border-[#1C1917] ${FOCUS_RING}`}>
                            Open Jobs
                        </Link>
                    )}
                    {!isStudent && !isTrainerOrLecturer && periodToggle}
                </DashboardHeader>
            )}

            {/* Admins open straight onto their shortcuts; the review queue sits at the bottom. */}
            {isAdmin && (
                <section aria-labelledby="admin-quick-access-title" className="space-y-3">
                    <h2 id="admin-quick-access-title" className="text-base font-semibold text-[#1C1917]">Quick Access</h2>
                    <AdminQuickAccess />
                </section>
            )}

            {/* Anything the user must act on comes before figures and shortcuts. */}
            {isTechnician && standingQ.data?.contractorOnboarding === 'invited' && <ContractorOnboardingBanner />}
            {isVendor && !applicationsQ.isLoading && !complianceQ.isLoading && !reordersQ.isLoading && !ledgerQ.isLoading && <VendorAttentionPanel items={vendorAttentionItems} />}
            {isVendor && !complianceQ.isLoading && !complianceQ.error && monthly.submitted && <MonthlyCompliancePrompt month={monthly.month} submitted />}

            {failedSources.length > 0 && (
                <Notice tone="danger" role="alert" icon={AlertTriangle}>
                    Some figures could not be loaded ({failedSources.join(', ')}). They are shown as a dash, not as zero.{' '}
                    <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">Refresh the Page</button> to try again.
                </Notice>
            )}


            {/* Technicians and contractors: registration status first, then the tools they use on site. */}
            {showStanding && <StandingPanel standing={standingQ.data} now={statsNow} />}
            {isTechnician && nowMs > 0 && !jobsQ.isLoading && !cocQ.isLoading && !gasLogsQ.isLoading && (
                <GettingStartedChecklist items={checklist} storageKey={`coolpro_checklist_${session.id}`} />
            )}
            {isTechnician && (
                <section aria-labelledby="quick-tools-title" className="space-y-3">
                    <h2 id="quick-tools-title" className="text-base font-semibold text-[#1C1917]">Quick Tools</h2>
                    <DigitalToolkitLauncher />
                </section>
            )}

            {/* The learner's own courses come before any figures. */}
            {isStudent && <MyCoursesPanel courses={learnerCourses} loading={coursesQ.isLoading || enrollmentsQ.isLoading || progressQ.isLoading} />}

            {/* Trainers act on the grading queue first. */}
            {isTrainerOrLecturer && <GradingQueuePanel pending={pendingSubmissions} loading={submissionsQ.isLoading} />}

            <section aria-labelledby="key-figures-title" className="space-y-2">
                {isAdmin ? (
                    <div>
                        <h2 id="key-figures-title" className="text-base font-semibold text-[#1C1917]">Key Figures</h2>
                        <p className="text-xs text-[#57534E]">The period applies to refrigerant requested only. The region applies to the technician figures only. Each tile says which it follows.</p>
                    </div>
                ) : (
                    <h2 id="key-figures-title" className="sr-only">Key Figures</h2>
                )}
                <div className={`grid grid-cols-2 gap-3 ${isAdmin ? 'lg:grid-cols-4' : isTechnician ? 'xl:grid-cols-5' : 'lg:grid-cols-4'}`}>
                    {statCards.map((stat) => (
                        <StatTile
                            key={stat.label}
                            label={stat.label}
                            value={stat.value}
                            note={stat.note}
                            attention={ATTENTION_CARDS.has(stat.label) && Number(stat.value) > 0}
                        />
                    ))}
                </div>
                <Drilldown label="How These Figures Are Counted" className="rounded-lg border border-[#E5E0DB] bg-white">
                    <dl className="space-y-2">
                        {statCards.map((stat) => (
                            <div key={stat.label}>
                                <dt className="font-semibold text-[#1C1917]">{stat.label}</dt>
                                <dd>{stat.definition}</dd>
                            </div>
                        ))}
                    </dl>
                </Drilldown>
            </section>

            {isVendor && (
                <>
                    {quickActionsPanel}
                    <VendorQuotaPanel quota={vendorQuota} />
                    <VendorReordersPanel reorders={reorders} />
                    <VendorCompliancePanel apps={complianceApps} />
                    <RecentBuyerChecksPanel checks={verificationsQ.isLoading ? undefined : recentBuyerChecks} />
                </>
            )}

            {isTrainerOrLecturer && (
                <>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <TrainerCoursesPanel courses={managedCourses} stats={trainerStatsQ.data?.courses} loading={coursesQ.isLoading} />
                        <TrainingSessionsPanel sessions={trainingSessions} loading={sessionsQ.isLoading} />
                    </div>
                    <ReadyForCertificatePanel items={trainerStatsQ.isLoading ? undefined : trainerStatsQ.data?.readyForCertificate ?? []} />
                    {quickActionsPanel}
                </>
            )}

            {isStudent && (
                <>
                    <AvailableCoursesPanel courses={availableCourses} loading={coursesQ.isLoading || enrollmentsQ.isLoading} />
                    {quickActionsPanel}
                </>
            )}

            {isTechnician && (
                <>
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <UpcomingJobsPanel jobs={scheduledJobs} loading={jobsQ.isLoading} />
                        <CocRequestsPanel requests={recentCocRequests} awaiting={cocAwaiting} approved={cocApproved} loading={cocQ.isLoading} />
                    </div>
                    <RefrigerantActivityPanel logs={recentLogs} loading={gasLogsQ.isLoading} />
                </>
            )}

            {/* Needs Review comes last on the admin dashboard. */}
            {isAdmin && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className={hasQueue ? 'lg:col-span-2' : 'hidden'}>
                        <ReviewQueuePanel items={queueQ.data?.items} total={queueQ.data?.total} loading={queueQ.isLoading} failed={Boolean(queueQ.error)} />
                    </div>
                    <div className={`space-y-4 ${hasQueue ? '' : 'lg:col-span-3'}`}>
                        <RecentActivityPanel page={activityQ.data} loading={activityQ.isLoading} failed={Boolean(activityQ.error)} now={nowMs} />
                    </div>
                </div>
            )}

            <DashboardEventsCalendar />
        </div>
    );
}
