'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Award, BadgeCheck, CheckCircle2, Circle, GraduationCap, ShieldCheck, X } from 'lucide-react';
import { PANEL, FOCUS_RING, Notice, TextLink } from './DashboardCard';
import type { MyStanding } from '@/lib/api';
import { describeRenewal, renewalState, summariseCertifications, type ChecklistItem, type RenewalState } from '@/lib/membership-status';
import { examState, progressPercent } from '@/lib/course-progress';
import type { ReadyForCertificate } from '@/lib/course-stats';
import type { AttentionItem } from '@/lib/vendor-status';
import type { QuotaUsage } from '@/lib/supplier-quota';
import { quotaRemainingKg } from '@/lib/vendor-status';

const CARD = PANEL;
const STATE_STYLE: Record<RenewalState, string> = {
  expired: 'bg-red-50 text-red-800 border-red-300',
  'due-soon': 'bg-[#FEF3C7] text-[#78350F] border-[#B45309]/40',
  ok: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/40',
  unknown: 'bg-[#FAFAF9] text-[#44403C] border-[#E5E0DB]',
};

function Header({ title, subtitle, action }: { title: string; subtitle?: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#E5E0DB] px-5 py-3 sm:px-6">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-[#1C1917]">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-[#57534E]">{subtitle}</p>}
      </div>
      {action && <TextLink href={action.href}>{action.label}</TextLink>}
    </div>
  );
}

/** A technician's registration, membership and certificates, with renewal warnings. */
export function StandingPanel({ standing, now }: { standing: MyStanding | undefined; now: number }) {
  if (!standing) return <div className="h-40 animate-pulse rounded-lg border border-[#E5E0DB] bg-[#FAFAF9]" aria-label="Loading your standing" />;
  const { technician, membership } = standing;

  if (!technician && !membership) {
    return (
      <section className={CARD} aria-label="Registration and membership">
        <Header title="Registration and Membership" />
        <p className="px-5 sm:px-6 py-5 text-sm text-[#57534E]">
          We could not find a technician registry record linked to your email. If you expect one, contact HEVACRAZ at info@hevacraz.co.zw.
        </p>
      </section>
    );
  }

  const certSummary = summariseCertifications(technician?.certifications ?? [], now);
  const rows: Array<{ label: string; value: string; detail: string; state: RenewalState }> = [];
  if (technician) {
    rows.push({ label: `Registry ${technician.registrationNumber}`, value: technician.status, detail: describeRenewal(technician.expiryDate, now), state: renewalState(technician.expiryDate, now) });
  }
  if (membership) {
    rows.push({ label: `Membership ${membership.membershipNumber}`, value: membership.status, detail: describeRenewal(membership.expiryDate, now), state: membership.status === 'expired' ? 'expired' : renewalState(membership.expiryDate, now) });
  }
  const needsRenewal = rows.some((row) => row.state === 'expired' || row.state === 'due-soon');

  return (
    <section className={CARD} aria-label="Registration and membership">
      <Header title="Registration and Membership" subtitle="Your registry record and membership" />
      <div className="divide-y divide-[#E5E0DB]">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-[#1C1917]">{row.label}</p>
              <p className="text-xs text-[#57534E] mt-0.5 capitalize">{row.value}</p>
            </div>
            <span className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${STATE_STYLE[row.state]}`}>{row.detail}</span>
          </div>
        ))}
        {technician && (
          <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4">
            <Link href="/certifications" className="text-sm font-semibold text-[#1C1917] underline underline-offset-2">Qualifications on Your Registry Record</Link>
            <p className="text-xs text-[#44403C]">
              <span className="font-semibold text-[#2F4A2F]">{certSummary.valid} valid</span>
              {certSummary.expiringSoon > 0 && <span className="ml-2 font-semibold text-[#78350F]">{certSummary.expiringSoon} expiring within 90 days</span>}
              {certSummary.expired > 0 && <span className="ml-2 font-semibold text-red-700">{certSummary.expired} expired</span>}
            </p>
          </div>
        )}
      </div>
      {needsRenewal && (
        <p className="border-t border-[#B45309]/40 bg-[#FEF3C7] px-5 py-3 text-xs text-[#78350F] sm:px-6">
          Something is due for renewal. Email{' '}
          <a href="mailto:info@hevacraz.co.zw?subject=Renewal" className="font-semibold underline">info@hevacraz.co.zw</a>{' '}
          with your registry number to renew.
        </p>
      )}
    </section>
  );
}

/** First steps for someone new. Dismissible, and hidden once every step is done. */
export function GettingStartedChecklist({ items, storageKey }: { items: ChecklistItem[]; storageKey: string }) {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem(storageKey) === '1';
    } catch {
      return false;
    }
  });
  const remaining = items.filter((item) => !item.done).length;
  if (dismissed || remaining === 0) return null;

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // The checklist simply comes back next visit; nothing is lost.
    }
  }

  return (
    <section className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-5" aria-labelledby="getting-started-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="getting-started-title" className="text-base font-semibold text-[#1C1917]">Getting Started</h2>
          <p className="mt-0.5 text-xs text-[#57534E]">{remaining} step{remaining === 1 ? '' : 's'} left to make the most of the registry</p>
        </div>
        <button type="button" onClick={dismiss} aria-label="Hide getting started" className={`-m-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#57534E] hover:text-[#1C1917] ${FOCUS_RING}`}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.key}>
            <Link href={item.href} className={`flex min-h-11 items-center gap-2 rounded-lg border border-[#E5E0DB] bg-white px-3 py-2 text-sm text-[#1C1917] hover:border-[#1C1917] ${FOCUS_RING}`}>
              {item.done ? <CheckCircle2 className="h-4 w-4 text-[#5A7D5A]" aria-hidden="true" /> : <Circle className="h-4 w-4 text-[#78716C]" aria-hidden="true" />}
              <span className={item.done ? 'line-through text-[#57534E]' : ''}>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ContractorOnboardingBanner() {
  return (
    <Notice tone="warning" icon={AlertTriangle} href="/contractor-onboarding" action="Complete onboarding">
      Finish setting up your business profile. It takes two minutes.
    </Notice>
  );
}

/** Learners who passed an exam and are waiting for a certificate request. */
export function ReadyForCertificatePanel({ items }: { items: ReadyForCertificate[] | undefined }) {
  return (
    <section className={CARD} aria-label="Ready for a certificate">
      <Header title="Ready for a Certificate" subtitle="Passed an exam, no certificate request yet" action={{ href: '/certifications', label: 'Open Certificates' }} />
      {!items ? (
        <div className="px-5 sm:px-6 py-6 text-sm text-[#57534E]">Loading…</div>
      ) : items.length === 0 ? (
        <div className="px-5 sm:px-6 py-8 text-center">
          <Award className="h-8 w-8 text-[#A8A29E] mx-auto mb-2" />
          <p className="text-sm text-[#57534E]">No one is waiting. Learners who pass an exam on your courses appear here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {items.map((item) => (
            <li key={item.submissionId} className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3">
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#1C1917] truncate">{item.studentName}</span>
                <span className="block text-xs text-[#57534E] truncate">{item.courseTitle}</span>
              </span>
              <span className="shrink-0 rounded-full bg-[#EEF3EE] px-2.5 py-1 text-xs font-semibold text-[#2F4A2F]">{item.score}%</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export interface LearnerCourse {
  id: string;
  title: string;
  moduleCount: number;
  completedModules: number;
  enrolled: boolean;
  submissions: Array<{ status: string; passed?: boolean | null }>;
}

const EXAM_LABEL = { 'not-taken': 'Exam not taken', 'awaiting-grading': 'Awaiting grading', passed: 'Exam passed', failed: 'Exam not passed' } as const;
const EXAM_STYLE = {
  'not-taken': 'bg-[#FAFAF9] text-[#44403C] border-[#E5E0DB]',
  'awaiting-grading': 'bg-[#FEF3C7] text-[#78350F] border-[#B45309]/40',
  passed: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/40',
  failed: 'bg-red-50 text-red-800 border-red-300',
} as const;

/** A learner's enrolled courses, with progress and exam result. */
export function MyCoursesPanel({ courses, loading }: { courses: LearnerCourse[]; loading: boolean }) {
  const enrolled = courses.filter((course) => course.enrolled);
  return (
    <section className={CARD} aria-label="My courses">
      <Header title="My Courses" subtitle="Progress and exam results" action={{ href: '/learn', label: 'Open Learning Hub' }} />
      {loading ? (
        <div className="px-5 sm:px-6 py-6 text-sm text-[#57534E]">Loading…</div>
      ) : enrolled.length === 0 ? (
        <div className="px-5 sm:px-6 py-8 text-center">
          <GraduationCap className="h-8 w-8 text-[#A8A29E] mx-auto mb-2" />
          <p className="text-sm text-[#57534E]">You have not started a course yet.</p>
          <Link href="/learn" className={`mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#B45309] hover:underline ${FOCUS_RING}`}>
            Browse Courses <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {enrolled.map((course) => {
            const percent = progressPercent(course.completedModules, course.moduleCount);
            const exam = examState(course.submissions);
            return (
              <li key={course.id} className="px-5 sm:px-6 py-4">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/learn/${course.id}`} className="text-sm font-semibold text-[#1C1917] truncate hover:underline">{course.title}</Link>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${EXAM_STYLE[exam.state]}`}>
                    {EXAM_LABEL[exam.state]}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5E0DB]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.title} progress`}>
                    <div className="h-full rounded-full bg-[#5A7D5A]" style={{ width: `${percent}%` }} />
                  </div>
                  <span className="text-xs text-[#57534E] tabular-nums">{course.completedModules}/{course.moduleCount} modules</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Reminds a supplier to file this month's compliance certificate. */
export function MonthlyCompliancePrompt({ month, submitted }: { month: string; submitted: boolean }) {
  return submitted ? (
    <Notice tone="success" icon={BadgeCheck} role="status">Your compliance certificate for {month} has been submitted.</Notice>
  ) : (
    <Notice tone="warning" icon={ShieldCheck} href="/supplier-compliance" action="Submit it now">No compliance certificate filed for {month} yet</Notice>
  );
}

/** A supplier's latest buyer verifications. */
export function RecentBuyerChecksPanel({ checks }: { checks: Array<{ id: string; query: string; result: string; createdAt: string }> | undefined }) {
  return (
    <section className={CARD} aria-label="Recent buyer checks">
      <Header title="Recent Buyer Checks" subtitle="Technician verifications you ran" action={{ href: '/suppliers/verify-buyer', label: 'Verify a Buyer' }} />
      {!checks ? (
        <div className="px-5 sm:px-6 py-6 text-sm text-[#57534E]">Loading…</div>
      ) : checks.length === 0 ? (
        <p className="px-5 sm:px-6 py-8 text-center text-sm text-[#57534E]">You have not verified a buyer yet. Check a technician is registered before each sale.</p>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {checks.map((check) => (
            <li key={check.id} className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3">
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#1C1917] truncate">{check.query}</span>
                <span className="block text-xs text-[#57534E]">{new Date(check.createdAt).toLocaleDateString('en-ZW')}</span>
              </span>
              <span className="shrink-0 text-xs font-semibold capitalize text-[#44403C]">{check.result.replace(/[-_]/g, ' ')}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** What a supplier needs to act on now. Renders nothing when there is nothing to do. */
export function VendorAttentionPanel({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="Needs your attention" className="space-y-2">
      {items.map((item) => (
        <Notice key={item.id} tone={item.tone === 'danger' ? 'danger' : 'warning'} icon={AlertTriangle} href={item.href} action={item.action}>
          {item.message}
        </Notice>
      ))}
    </section>
  );
}

const QUOTA_BAR: Record<QuotaUsage['status'], string> = {
  'no-quota': 'bg-[#A8A29E]',
  'within-quota': 'bg-[#5A7D5A]',
  'near-limit': 'bg-[#B45309]',
  exceeded: 'bg-red-700',
};

/** The supplier's own annual import quota and how much of it this year's sales have used. */
export function VendorQuotaPanel({ quota }: { quota: QuotaUsage }) {
  const remaining = quotaRemainingKg(quota);
  const percent = Math.min(100, Math.round(quota.usagePercent ?? 0));
  return (
    <section className={CARD} aria-label="Annual import quota">
      <Header title="Annual Import Quota" subtitle="Sales this calendar year against the quota set for your company" />
      <div className="space-y-3 px-5 sm:px-6 py-5">
        {quota.quotaKg === null ? (
          <p className="text-sm text-[#57534E]">No quota has been set for your company yet. {Math.round(quota.salesKg).toLocaleString()} kg sold so far this year. Contact HEVACRAZ to have one set.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-[#1C1917]">{Math.round(quota.salesKg).toLocaleString()} of {quota.quotaKg.toLocaleString()} kg sold</p>
              <p className="text-xs text-[#57534E]">{remaining !== null && remaining > 0 ? `${Math.round(remaining).toLocaleString()} kg left this year` : 'Quota used up'}</p>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#E5E0DB]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Quota used">
              <div className={`h-full ${QUOTA_BAR[quota.status]}`} style={{ width: `${percent}%` }} />
            </div>
            <p className="text-xs text-[#57534E]">
              {quota.status === 'exceeded' ? 'You are over your quota.' : quota.status === 'near-limit' ? 'Close to your quota. Check before the next sale.' : `${percent}% used.`}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

const REORDER_STAGE: Record<string, { label: string; style: string }> = {
  pending_hevacraz: { label: 'With HEVACRAZ', style: 'bg-[#FEF3C7] text-[#78350F] border-[#B45309]/40' },
  pending_nou: { label: 'With NOU', style: 'bg-[#FAFAF9] text-[#1C1917] border-[#E5E0DB]' },
  approved: { label: 'Approved', style: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/40' },
  rejected: { label: 'Rejected', style: 'bg-red-50 text-red-800 border-red-300' },
};

export interface ReorderRow {
  id: string;
  gasType: string;
  quantityKg: number;
  purpose: string;
  reorderType?: string;
  status: string;
  rejectionReason?: string;
  rejectedBy?: string;
  createdAt: string;
}

/** A supplier's latest reorders, with the stage each one has reached and why any were rejected. */
export function VendorReordersPanel({ reorders }: { reorders: ReorderRow[] }) {
  return (
    <section className={CARD} aria-label="Recent reorders">
      <Header title="Recent Reorders" subtitle="Your submitted gas reorder requests" action={{ href: '/suppliers/reorder', label: 'View All' }} />
      {reorders.length === 0 ? (
        <div className="px-5 sm:px-6 py-10 text-center">
          <p className="text-sm text-[#57534E]">No reorders submitted yet.</p>
          <Link href="/suppliers/reorder" className={`mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#92400E] ${FOCUS_RING}`}>
            Submit a Reorder <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {reorders.slice(0, 5).map((reorder) => {
            const stage = REORDER_STAGE[reorder.status] ?? { label: reorder.status.replace(/_/g, ' '), style: 'bg-[#FAFAF9] text-[#44403C] border-[#E5E0DB]' };
            return (
              <li key={reorder.id} className="px-5 sm:px-6 py-4">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#1C1917]">{reorder.gasType} · {reorder.quantityKg.toLocaleString()} kg</p>
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${stage.style}`}>{stage.label}</span>
                      {reorder.reorderType === 'recovery' && <span className="inline-flex rounded-full border border-[#E5E0DB] bg-[#F5F5F4] px-2 py-0.5 text-xs font-semibold text-[#44403C]">Recovery return</span>}
                    </div>
                    <p className="mt-1 text-xs text-[#57534E]">{reorder.purpose}</p>
                  </div>
                  <span className="shrink-0 text-xs text-[#57534E]">{new Date(reorder.createdAt).toLocaleDateString('en-ZW')}</span>
                </div>
                {reorder.status === 'rejected' && (
                  <p className="mt-2 text-xs text-red-700">
                    Rejected{reorder.rejectedBy ? ` by ${reorder.rejectedBy === 'nou' ? 'NOU' : 'HEVACRAZ'}` : ''}{reorder.rejectionReason ? `: ${reorder.rejectionReason}` : '.'}{' '}
                    <Link href="/suppliers/reorder" className="font-semibold underline">Submit a Corrected Reorder</Link>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const COMPLIANCE_STYLE: Record<string, string> = {
  approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/40',
  rejected: 'bg-red-50 text-red-800 border-red-300',
  submitted: 'bg-[#FEF3C7] text-[#78350F] border-[#B45309]/40',
  'under-review': 'bg-[#FEF3C7] text-[#78350F] border-[#B45309]/40',
  draft: 'bg-[#FAFAF9] text-[#44403C] border-[#E5E0DB]',
};

export interface ComplianceRow {
  id: string;
  certificateType: string;
  monthCoverage: string;
  sitesCovered: number;
  status: string;
  notes?: string;
}

/** A supplier's latest compliance applications, colour-coded, with the reviewer's note when one was rejected. */
export function VendorCompliancePanel({ apps }: { apps: ComplianceRow[] }) {
  return (
    <section className={CARD} aria-label="Compliance certificates">
      <Header title="Compliance Certificates" subtitle="Distribution compliance and NOU reporting status" action={{ href: '/supplier-compliance', label: 'Manage' }} />
      {apps.length === 0 ? (
        <div className="px-5 sm:px-6 py-10 text-center">
          <p className="text-sm text-[#57534E]">No compliance applications submitted yet.</p>
          <Link href="/supplier-compliance" className={`mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#B45309] hover:underline ${FOCUS_RING}`}>
            Apply for a Compliance Certificate <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {apps.slice(0, 5).map((app) => (
            <li key={app.id} className="px-5 sm:px-6 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold capitalize text-[#1C1917]">{app.certificateType.replace(/-/g, ' ')}</p>
                  <p className="mt-0.5 text-xs text-[#57534E]">{app.monthCoverage} · {app.sitesCovered} site{Number(app.sitesCovered) === 1 ? '' : 's'}</p>
                </div>
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold capitalize ${COMPLIANCE_STYLE[app.status] ?? COMPLIANCE_STYLE.draft}`}>{app.status.replace('-', ' ')}</span>
              </div>
              {app.status === 'rejected' && app.notes && <p className="mt-2 text-xs text-red-700">Reviewer note: {app.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
