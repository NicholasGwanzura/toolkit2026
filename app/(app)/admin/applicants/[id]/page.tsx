'use client';

import { SHOW_TECHNICIAN_SKILLS, technicianSkillsLabel } from '@/lib/technician-skills';
import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  MapPin,
  Award,
  MailWarning,
  Send,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { formatDateTime } from '@/lib/format-date';
import { lastEmailNote } from '@/lib/application-email-note';
import { useTechnicianApplications, useMemberships, approveTechnicianApplication, rejectTechnicianApplication, adminResendConfirmation } from '@/lib/api';
import { RegistryMatchPrompt, registryMatchFrom, type RegistryMatch } from '@/components/admin/RegistryMatchPrompt';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import { AuditTrail } from '@/components/admin/AuditTrail';
import { ApplicationDocuments } from '@/components/admin/ApplicationDocuments';
import { RejectApplicationDialog } from '@/components/admin/RejectApplicationDialog';
import { approvalConsequence } from '@/lib/approval-text';
import type { RejectionNotes } from '@/lib/api';
import type { ApplicationStatus } from '@/types/index';

// One scrolling review page; the headings double as jump links.
const SECTIONS = [
  ['overview', 'Overview'],
  ['documents', 'Uploaded Documents'],
  ['personal', 'Personal Information'],
  ['contact', 'Contact & Location'],
  ['skills', 'Skills & RAC Sub-sectors'],
  ['survey', 'Survey Questions & Answers'],
  ['membership', 'Membership Information'],
  ['audit', 'Audit Trail'],
] as const;

function Section({ id, children }: { id: (typeof SECTIONS)[number][0]; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-40 rounded-lg border border-[#E5E0DB] bg-white p-6">
      <h2 id={`${id}-heading`} className="mb-4 text-base font-semibold text-[#1C1917]">
        {SECTIONS.find(([key]) => key === id)?.[1]}
      </h2>
      {children}
    </section>
  );
}

const STATUS_BADGE: Record<ApplicationStatus, string> = {
  submitted: 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  'under-review': 'bg-[#F5F5F4] text-[#44403C] border-[#E5E0DB]',
  approved: 'bg-[#EEF3EE] text-[#2F4A2F] border-[#5A7D5A]/30',
  rejected: 'bg-[#F5F5F4] text-[#57534E] border-[#E5E0DB]',
};

function formatDate(iso?: string) {
  if (!iso) return '—';
  return formatDateTime(iso);
}

function Field({ label, value, mono }: { label: string; value?: string | number | null; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#78716C]">{label}</p>
      <p className={`mt-1 text-sm text-[#1C1917] ${mono ? 'font-mono text-[13px]' : ''}`}>{value || value === 0 ? String(value) : '—'}</p>
    </div>
  );
}

function surveyLabel(key: string) {
  return key.replace(/([A-Z])/g, ' $1').replace(/^\w/, (c) => c.toUpperCase());
}

export default function ApplicantDrilldownPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();
  const { data: applications } = useTechnicianApplications();
  const { data: memberships } = useMemberships();

  const [acting, setActing] = useState(false);
  const [showApprove, setShowApprove] = useState(false);
  const [registryMatch, setRegistryMatch] = useState<RegistryMatch | null>(null);
  const [showReject, setShowReject] = useState(false);

  const app = useMemo(() => applications?.find((a) => a.id === params.id), [applications, params.id]);
  const membership = useMemo(
    () => memberships?.find((m) => m.applicationId === params.id || m.technicianId === app?.approvedTechnicianId),
    [memberships, params.id, app?.approvedTechnicianId],
  );

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="h-8 w-8 border-2 border-[#D6D3D1] border-t-[#1C1917] rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== 'org_admin') {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Access restricted. This page is for HEVACRAZ admins only.
      </div>
    );
  }

  if (!applications) {
    return <div className="p-8 text-center text-sm text-[#78716C]">Loading…</div>;
  }

  if (!app) {
    return (
      <div className="space-y-4">
        <Link href="/admin/applicants" className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]">
          <ArrowLeft className="h-4 w-4" /> Back to Applicants
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">Applicant not found.</div>
      </div>
    );
  }

  const canReview = app.status === 'submitted' || app.status === 'under-review';

  const handleApprove = async (linkToExisting = false) => {
    setActing(true);
    try {
      await approveTechnicianApplication(app.id, { linkToExisting });
      success(linkToExisting ? 'Application approved and linked to the existing registry record.' : 'Application approved and membership created.');
      setShowApprove(false);
      setRegistryMatch(null);
    } catch (err) {
      const match = registryMatchFrom(err);
      if (match) {
        setShowApprove(false);
        setRegistryMatch(match);
      } else {
        toastError(err instanceof Error ? err.message : 'Failed to approve application.');
      }
    } finally {
      setActing(false);
    }
  };

  const handleReject = async (notes: RejectionNotes) => {
    setActing(true);
    try {
      await rejectTechnicianApplication(app.id, notes);
      success(`${app.name}'s application was rejected.`);
      setShowReject(false);
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Failed to reject application.');
    } finally {
      setActing(false);
    }
  };

  const surveyEntries = app.surveyData ? Object.entries(app.surveyData).filter(([, v]) => v !== undefined && v !== null && v !== '') : [];

  return (
    <div className="space-y-6">
      <div className="sticky top-0 z-20 -mx-2 flex flex-col gap-4 border-b border-[#E5E0DB] bg-[#FAFAF9]/95 px-2 py-3 backdrop-blur sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button onClick={() => router.push('/admin/applicants')} className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]">
            <ArrowLeft className="h-4 w-4" /> Back to Applicants
          </button>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-[#1C1917]">{app.name}</h1>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[app.status]}`}>
              {app.status === 'under-review' ? 'Under review' : app.status.charAt(0).toUpperCase() + app.status.slice(1)}
            </span>
            {app.emailUnconfirmed && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E0DB] bg-white px-2.5 py-0.5 text-xs font-medium text-[#B45309]">
                <MailWarning className="h-3 w-3" aria-hidden="true" /> Email not confirmed
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#78716C]">{app.specialization} · {app.province} · Submitted <span className="font-mono text-[13px]">{formatDate(app.submittedAt)}</span></p>
        </div>

        {canReview && (
          <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <button
              onClick={() => setShowApprove(true)}
              disabled={acting || app.emailUnconfirmed}
              className="inline-flex items-center gap-2 rounded-md bg-[#1C1917] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#44403C] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" /> Approve Application
            </button>
            <button
              onClick={() => setShowReject(true)}
              disabled={acting}
              className="inline-flex items-center gap-2 rounded-md border border-[#E5E0DB] bg-white px-5 py-2.5 text-sm font-medium text-red-700 transition hover:bg-[#FAFAF9] disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" /> Reject Application
            </button>
          </div>
          {app.emailUnconfirmed && (
            <div className="max-w-xs text-right text-xs leading-5">
              <p className="font-medium text-[#B45309]">Waiting for the applicant to confirm their email.</p>
              {lastEmailNote(app.lastEmail) && <p className="text-[#57534E]">{lastEmailNote(app.lastEmail)!.text}.</p>}
              <button
                type="button"
                disabled={acting}
                onClick={async () => {
                  try {
                    await adminResendConfirmation('technician_application', app.id);
                    success(`Confirmation email sent to ${app.email}.`);
                  } catch (err) {
                    toastError(err instanceof Error ? err.message : 'Could not send the confirmation email.');
                  }
                }}
                className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-[#1C1917] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F5F5F4] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> Resend Confirmation Email
              </button>
            </div>
          )}
          </div>
        )}
      </div>

      <nav aria-label="Application sections" className="flex flex-wrap gap-x-4 gap-y-1">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="text-sm font-medium text-[#1C1917] underline-offset-2 hover:underline">{label}</a>
        ))}
      </nav>

      <Section id="overview">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Full Name" value={app.name} />
            <Field label="RAC Sub-Sector" value={app.specialization} />
            {SHOW_TECHNICIAN_SKILLS && <Field label="Technician Skills" value={technicianSkillsLabel(app.technicianSkills)} />}
            <Field label="Registration Number" value={app.registrationNumber} mono />
            <Field label="Employment Status" value={app.employmentStatus} />
            <Field label="Years of Experience" value={app.yearsExperience} mono />
            <Field label="Certifications Attached" value={app.certifications.length} />
            <Field label="Reviewed By" value={app.reviewedBy} />
            <Field label="Reviewed At" value={formatDate(app.reviewedAt)} mono />
            {app.reviewNote && (
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="text-xs font-semibold text-[#78716C]">Internal review note</p>
                <div className="mt-1 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3 text-sm text-[#44403C]">{app.reviewNote}</div>
              </div>
            )}
          </div>
      </Section>

      <Section id="documents">
        <ApplicationDocuments entityType="technician_application" entityId={app.id} defaultOpen />
      </Section>

      <Section id="personal">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Full Name" value={app.name} />
            <Field label="National ID" value={app.nationalId} />
            <Field label="Gender" value={app.surveyData?.gender} />
            <Field label="Age Group" value={app.surveyData?.ageGroup} />
            <Field label="Education Level" value={app.surveyData?.educationLevel} />
            <Field label="Preferred Language" value={app.surveyData?.preferredLanguage} />
          </div>
      </Section>

      <Section id="contact">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-start gap-2"><Mail className="mt-0.5 h-4 w-4 text-[#A8A29E]" /><Field label="Email" value={app.email} mono /></div>
            <div className="flex items-start gap-2"><Phone className="mt-0.5 h-4 w-4 text-[#A8A29E]" /><Field label="Phone" value={app.contactNumber} mono /></div>
            <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-[#A8A29E]" /><Field label="Province" value={app.province} /></div>
            <Field label="District" value={app.district} />
            <Field label="Region" value={app.region} />
            <Field label="Employer" value={app.employer} />
          </div>
      </Section>

      <Section id="skills">
          <div className="space-y-6">
            <div>
              <p className="mb-2 text-xs font-semibold text-[#78716C]">RAC Sub-sector</p>
              <span className="inline-flex rounded-full bg-[#F5F5F4] px-3 py-1 text-sm font-semibold text-[#44403C]">{app.specialization}</span>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-[#78716C]">Refrigerants handled</p>
              {app.refrigerantsHandled.length === 0 ? (
                <p className="text-sm text-[#78716C]">None specified.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {app.refrigerantsHandled.map((r) => (
                    <span key={r} className="rounded border border-[#E5E0DB] bg-[#FAFAF9] px-2.5 py-1 text-xs font-medium text-[#44403C]">{r}</span>
                  ))}
                </div>
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-[#78716C]">Certifications ({app.certifications.length})</p>
              {app.certifications.length === 0 ? (
                <p className="text-sm text-[#78716C]">None attached.</p>
              ) : (
                <div className="space-y-2">
                  {app.certifications.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-3 text-sm">
                      <Award className="h-4 w-4 text-amber-600" />
                      <span className="font-semibold text-[#1C1917]">{c.name}</span>
                      <span className="text-[#78716C]">· {c.issuingBody}</span>
                      {c.certificateNumber && <span className="text-[#78716C]">· #{c.certificateNumber}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
      </Section>

      <Section id="survey">
        {surveyEntries.length === 0 ? (
            <p className="text-sm text-[#78716C]">This applicant did not answer the optional sector survey.</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {surveyEntries.map(([key, value]) => (
                <Field key={key} label={surveyLabel(key)} value={String(value)} />
              ))}
            </div>
          )}
      </Section>

      <Section id="membership">
        {membership ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Membership Number" value={membership.membershipNumber} />
              <Field label="Type" value={membership.membershipType} />
              <Field label="Status" value={membership.status} />
              <Field label="Province" value={membership.province} />
              <Field label="Start Date" value={membership.startDate} />
              <Field label="Expiry Date" value={membership.expiryDate} />
              <Field label="Approved By" value={membership.approvedBy} />
              <Field label="Approved At" value={formatDate(membership.approvedAt)} mono />
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#E5E0DB] bg-[#FAFAF9] p-8 text-center">
              <UserIcon className="mx-auto mb-2 h-6 w-6 text-[#A8A29E]" />
              <p className="text-sm text-[#78716C]">
                {app.status === 'approved' ? 'No membership record found for this application.' : 'A membership is created automatically when this application is approved.'}
              </p>
            </div>
          )}
      </Section>

      <Section id="audit">
          <div className="space-y-6">
            <div>
              <p className="mb-3 text-xs font-semibold text-[#78716C]">Application history</p>
              <AuditTrail entityType="technician_application" entityId={app.id} />
            </div>
            {membership && (
              <div>
                <p className="mb-3 text-xs font-semibold text-[#78716C]">Membership history</p>
                <AuditTrail entityType="membership" entityId={membership.id} />
              </div>
            )}
          </div>
      </Section>
      <ConfirmModal
        open={showApprove}
        title="Approve Application"
        description={approvalConsequence('technicians', app.name)}
        confirmLabel={acting ? 'Approving…' : 'Approve'}
        variant="default"
        onConfirm={() => handleApprove(false)}
        onCancel={() => setShowApprove(false)}
      />

      {registryMatch && (
        <RegistryMatchPrompt match={registryMatch} busy={acting} onConfirm={() => handleApprove(true)} onCancel={() => setRegistryMatch(null)} />
      )}

      {showReject && (
        <RejectApplicationDialog name={app.name} busy={acting} onConfirm={handleReject} onCancel={() => setShowReject(false)} />
      )}
    </div>
  );
}
