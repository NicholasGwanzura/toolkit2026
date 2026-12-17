'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { DetailList } from '@/components/ui/DetailList';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CertificateQRCode } from '@/components/CertificateQRCode';
import { CertificateRequestsPanel } from '@/components/certifications/CertificateRequestsPanel';
import { RevokeCertificateDialog } from '@/components/admin/RevokeCertificateDialog';
import { CertificationDocumentsPanel } from '@/components/CertificationDocumentsPanel';
import { useAuth } from '@/lib/auth';
import { ZIMBABWE_PROVINCES } from '@/constants/registry';
import { passedAwaitingCertificate, storedCertificateExpiry } from '@/lib/certificates';
import { useTechnicians, useMyStanding, useCertificateRequests, createCertificateRequest, reviewCertificateRequest, revokeCertificate, useExamSubmissions, useCourses } from '@/lib/api';


type TrainerFormState = {
  /** Empty means a manual entry (for example an in-person practical). */
  examSubmissionId: string;
  technicianId: string;
  courseTitle: string;
  examDate: string;
  theoryScore: string;
  practicalScore: string;
  notes: string;
};

function SummaryStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-[#78716C]">{label}</p>
      <p className="mt-2 text-3xl font-bold text-[#1C1917]">{value}</p>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(value));
}

export default function CertificationsPage() {
  const { user: session } = useAuth();
  const isAdmin = session?.role === 'org_admin';
  const isTrainer = session?.role === 'trainer' || session?.role === 'lecturer';
  const isAdminOrTrainer = isAdmin || isTrainer;
  const { data: techniciansData } = useTechnicians(undefined, isAdminOrTrainer);
  const { data: requestsData, isLoading: requestsLoading, error: requestsError } = useCertificateRequests();
  const isLearner = Boolean(session) && !isAdminOrTrainer;
  const isFieldWorker = session?.role === 'technician' || session?.role === 'contractor';
  const { data: examSubmissionsData } = useExamSubmissions(isTrainer || isLearner);
  const { data: standing } = useMyStanding(isFieldWorker);
  const registryQualifications = standing?.technician?.certifications ?? [];
  const { data: coursesData } = useCourses(isAdminOrTrainer);
  const courseTitles = useMemo(() => (coursesData ?? []).filter(course => course.status === 'approved').map(course => course.title), [coursesData]);
  const passedExams = useMemo(
    () => (examSubmissionsData ?? []).filter(exam => exam.status === 'graded' && exam.passed),
    [examSubmissionsData],
  );
  const [nowRef] = useState(() => Date.now());
  const [notice, setNotice] = useState('');
  const [revoking, setRevoking] = useState<{ id: string; certificateNumber: string; holder: string } | null>(null);
  const [revokeBusy, setRevokeBusy] = useState(false);
  const [revokeError, setRevokeError] = useState('');
  const [trainerForm, setTrainerForm] = useState<TrainerFormState>({
    examSubmissionId: '',
    technicianId: '',
    courseTitle: '',
    examDate: new Date().toISOString().slice(0, 10),
    theoryScore: '',
    practicalScore: '',
    notes: '',
  });

  const requests = useMemo(() => requestsData ?? [], [requestsData]);

  const trainerRequests = useMemo(() => {
    if (!session) return [];
    return requests.filter(request => request.trainerEmail === session.email);
  }, [requests, session]);

  const provinceById = useMemo(
    () => new Map((techniciansData ?? []).map(tech => [tech.id, tech.province] as const)),
    [techniciansData],
  );

  const trainerSummary = useMemo(() => ({
    submitted: trainerRequests.filter(item => item.status === 'submitted-for-admin-approval').length,
    approved: trainerRequests.filter(item => item.status === 'admin-approved').length,
    issued: trainerRequests.filter(item => item.status === 'issued').length,
  }), [trainerRequests]);

  // Derive issued certs for this technician from stored requests
  const issuedCerts = useMemo(() => {
    return requests.filter(r => r.status === 'issued');
  }, [requests]);

  const pendingCerts = isLearner ? passedAwaitingCertificate(examSubmissionsData ?? [], requests) : [];

  // Only admin and trainer views need the technicians list — don't block technicians on this
  if (((isAdmin || isTrainer) && techniciansData === undefined) || requestsLoading) {
    return <div className="p-8 text-sm text-[#78716C]">Loading…</div>;
  }

  const copyProofLink = async (url: string) => {
    const full = new URL(url, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(full);
      setNotice('Proof link copied. Anyone with it can check this certificate.');
    } catch {
      setNotice(`Copy this link to share your certificate: ${full}`);
    }
  };

  const handleReviewRequest = async (requestId: string, action: 'approve' | 'reject' | 'issue') => {
    try {
      const updated = await reviewCertificateRequest(requestId, action);
      if (action === 'issue' && updated.certificateNumber) {
        setNotice(`Certificate ${updated.certificateNumber} can now be checked on the Public Verification Portal.`);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to update this request.');
    }
  };

  const handleDecision = async (requestId: string, decision: 'approve' | 'reject', reason: string) => {
    await reviewCertificateRequest(requestId, decision, reason);
  };

  const handleRevoke = async (reason: string) => {
    if (!revoking) return;
    setRevokeBusy(true);
    setRevokeError('');
    try {
      await revokeCertificate(revoking.id, reason);
      setNotice(`Certificate ${revoking.certificateNumber} has been revoked. The public verification page now shows it as revoked.`);
      setRevoking(null);
    } catch (err) {
      setRevokeError(err instanceof Error ? err.message : 'Failed to revoke this certificate.');
    } finally {
      setRevokeBusy(false);
    }
  };

  const handleTrainerSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const technician = (techniciansData ?? []).find(item => item.id === trainerForm.technicianId);
    const linked = trainerForm.examSubmissionId !== '';
    const validMark = (value: string) => value.trim() !== '' && Number(value) >= 0 && Number(value) <= 100;
    // A linked exam supplies the theory score on the server.
    const theoryScore = linked ? 0 : Number(trainerForm.theoryScore);
    const practicalScore = Number(trainerForm.practicalScore);

    if (!session || !technician || !trainerForm.courseTitle || !trainerForm.examDate) {
      setNotice('Choose a registered technician and complete the marking details first.');
      return;
    }

    if ((!linked && !validMark(trainerForm.theoryScore)) || !validMark(trainerForm.practicalScore)) {
      setNotice(linked ? 'Enter the practical score the learner actually earned, from 0 to 100.' : 'Enter the theory and practical scores the learner actually earned, from 0 to 100.');
      return;
    }

    try {
      await createCertificateRequest({
        technicianId: technician.id,
        technicianName: technician.name,
        technicianRegistrationNumber: technician.registrationNumber,
        technicianCompany: technician.employer ?? 'Independent technician',
        examSubmissionId: trainerForm.examSubmissionId || undefined,
        courseTitle: trainerForm.courseTitle,
        examDate: trainerForm.examDate,
        theoryScore,
        practicalScore,
        notes: trainerForm.notes.trim(),
      });
      setNotice(`Assessment recorded for ${technician.name} and submitted for admin approval.`);
      setTrainerForm((current) => ({
        ...current,
        examSubmissionId: '',
        theoryScore: '',
        practicalScore: '',
        notes: '',
      }));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to submit the assessment.');
    }
  };

  if (isAdmin) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#1C1917]">Certification Approvals</h1>
            <p className="mt-1 text-[#78716C]">
              Review trainer-marked assessments, approve certificate issuance, and manage the national certification queue.
            </p>
          </div>
          <div className="flex items-center gap-2 border border-[#E5E0DB] bg-[#F5F5F4] px-4 py-2">
            <ShieldCheck className="h-5 w-5 text-[#5A7D5A]" />
            <span className="text-sm font-semibold text-[#44403C]">Admin Approval Gate</span>
          </div>
        </div>

        {notice && <p role="status" className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-sm text-[#1C1917]">{notice}</p>}
        {revoking && (
          <RevokeCertificateDialog
            certificateNumber={revoking.certificateNumber}
            holder={revoking.holder}
            busy={revokeBusy}
            error={revokeError}
            onConfirm={handleRevoke}
            onCancel={() => setRevoking(null)}
          />
        )}

        <CertificateRequestsPanel
          requests={requests}
          provinceById={provinceById}
          provinces={ZIMBABWE_PROVINCES}
          error={requestsError ? 'Certificate requests could not be loaded. Refresh the page to try again.' : undefined}
          onDecision={handleDecision}
          onRevoke={(request) => { setRevokeError(''); setRevoking({ id: request.id, certificateNumber: request.certificateNumber!, holder: request.technicianName }); }}
        />
      </div>
    );
  }

  if (isTrainer && session) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#1C1917]">Trainer Certification Desk</h1>
            <p className="mt-1 text-[#78716C]">
              Mark registered technicians, submit certificate requests for admin approval, and issue certificates once approved.
            </p>
          </div>
          <div className="flex items-center gap-2 border border-[#5A7D5A]/30 bg-[#EEF3EE] px-4 py-2">
            <UserCheck className="h-5 w-5 text-[#5A7D5A]" />
            <span className="text-sm font-semibold text-[#2F4A2F]">Trainer Marking View</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SummaryStat label="Awaiting Admin" value={trainerSummary.submitted} />
          <SummaryStat label="Approved to Issue" value={trainerSummary.approved} />
          <SummaryStat label="Issued" value={trainerSummary.issued} />
        </div>

        <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
          <form onSubmit={handleTrainerSubmit} className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#1C1917]">Mark Exam and Submit Certificate Request</h2>
            <p className="mt-2 text-sm leading-6 text-[#57534E]">
              Choose a registered technician, record their theory and practical marks, then send the certificate request to admin for approval.
            </p>

            <div className="mt-5 grid gap-4">
              <select
                value={trainerForm.technicianId}
                onChange={(event) => setTrainerForm((current) => ({ ...current, technicianId: event.target.value }))}
                className="rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-[#1C1917]"
              >
                {(techniciansData ?? []).map((technician) => (
                  <option key={technician.id} value={technician.id}>
                    {technician.name} · {technician.registrationNumber} · {technician.employer ?? 'Independent'}
                  </option>
                ))}
              </select>

              <label className="grid gap-1 text-sm text-[#57534E]">
                Based on a graded exam
                <select
                  value={trainerForm.examSubmissionId}
                  onChange={(event) => setTrainerForm((current) => ({ ...current, examSubmissionId: event.target.value }))}
                  className="rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 text-[#1C1917] outline-none focus:ring-2 focus:ring-[#1C1917]"
                >
                  <option value="">Manual entry (for example an in-person practical)</option>
                  {passedExams.map((exam) => (
                    <option key={exam.id} value={exam.id}>
                      {exam.studentName} · {exam.courseTitle} · {exam.score}%
                    </option>
                  ))}
                </select>
                <span className="text-xs text-[#78716C]">
                  A linked exam supplies the course, date and theory score. The learner&apos;s email must match the technician&apos;s registry email.
                </span>
              </label>

              <select
                disabled={trainerForm.examSubmissionId !== ''}
                value={trainerForm.courseTitle}
                onChange={(event) => setTrainerForm((current) => ({ ...current, courseTitle: event.target.value }))}
                className="rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-[#1C1917]"
              >
                <option value="">{courseTitles.length === 0 ? 'No approved courses yet' : 'Choose the course'}</option>
                {courseTitles.map((title) => (
                  <option key={title} value={title}>{title}</option>
                ))}
              </select>

              <div className="grid gap-4 sm:grid-cols-3">
                <input
                  type="date"
                  disabled={trainerForm.examSubmissionId !== ''}
                  value={trainerForm.examDate}
                  onChange={(event) => setTrainerForm((current) => ({ ...current, examDate: event.target.value }))}
                  className="rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-[#1C1917]"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  disabled={trainerForm.examSubmissionId !== ''}
                  value={trainerForm.theoryScore}
                  onChange={(event) => setTrainerForm((current) => ({ ...current, theoryScore: event.target.value }))}
                  required={trainerForm.examSubmissionId === ''}
                  aria-label="Theory score, percent"
                  placeholder={trainerForm.examSubmissionId !== '' ? 'From the exam' : 'Theory %'}
                  className="rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-[#1C1917]"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={trainerForm.practicalScore}
                  onChange={(event) => setTrainerForm((current) => ({ ...current, practicalScore: event.target.value }))}
                  required
                  aria-label="Practical score, percent"
                  placeholder="Practical %"
                  className="rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-[#1C1917]"
                />
              </div>

              <textarea
                rows={4}
                value={trainerForm.notes}
                onChange={(event) => setTrainerForm((current) => ({ ...current, notes: event.target.value }))}
                placeholder="Trainer notes and practical observations"
                className="rounded-lg border border-[#E5E0DB] bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-[#1C1917]"
              />
            </div>

            <button
              type="submit"
              className="mt-5 rounded-lg inline-flex items-center gap-2 bg-[#B45309] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              <Send className="h-4 w-4" />
              Submit for Admin Approval
            </button>

            {notice && (
              <div className="mt-4 rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-sm text-[#44403C]">
                {notice}
              </div>
            )}
          </form>

          <div className="space-y-4">
            {trainerRequests.map((request) => (
              <div key={request.id} className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1C1917]">{request.technicianName}</p>
                    <p className="mt-1 text-sm text-[#78716C]">{request.courseTitle}</p>
                  </div>
                  <span className=" bg-[#F5F5F4] px-3 py-1 text-xs font-semibold text-[#44403C]">
                    {request.status.replace(/-/g, ' ')}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <ScoreCard label="Theory" value={`${request.theoryScore}%`} />
                  <ScoreCard label="Practical" value={`${request.practicalScore}%`} />
                  <ScoreCard label="Overall" value={`${request.overallScore}%`} />
                </div>
                {request.certificateNumber && (
                  <p className="mt-4 text-sm font-semibold text-[#2F4A2F]">
                    Certificate issued: {request.certificateNumber}
                  </p>
                )}
                {request.status === 'admin-approved' && (
                  <button
                    onClick={() => handleReviewRequest(request.id, 'issue')}
                    className="mt-4 rounded-lg bg-[#5A7D5A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2F4A2F]"
                  >
                    Issue Certificate
                  </button>
                )}
                {request.status === 'issued' && request.verificationUrl && (
                  <div className="mt-4 space-y-3">
                    <CertificateQRCode
                      value={request.verificationUrl}
                      title="Public Verification Portal"
                    />
                    <a
                      href={request.verificationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex text-sm font-semibold text-[#B45309] transition hover:text-[#B45309]"
                    >
                      Open Verification Link
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const DAY = 1000 * 60 * 60 * 24;
  const qualificationRows = registryQualifications.map(item => {
    const label = item.status.toLowerCase();
    const days = item.expiryDate ? Math.ceil((new Date(item.expiryDate).getTime() - nowRef) / DAY) : null;
    const state: 'expired' | 'expiring' | 'valid' | 'other' =
      label.includes('expired') || label.includes('revoked') || (days !== null && days <= 0) ? 'expired'
        : days !== null && days <= 90 ? 'expiring'
          : label === 'valid' || label === 'active' ? 'valid' : 'other';
    return { ...item, days, state };
  });
  const awaitingCount = pendingCerts.length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">My Certifications</h1>
        <p className="mt-1 text-sm text-[#57534E]">Your certificates, registry qualifications and training record.</p>
        <dl className="mt-4 grid grid-cols-3 gap-px border border-[#E5E0DB] bg-[#E5E0DB]">
          {[
            { label: 'Certificates', value: issuedCerts.length },
            { label: 'Qualifications', value: registryQualifications.length },
            { label: 'Awaiting Certificate', value: awaitingCount },
          ].map(stat => (
            <div key={stat.label} className="min-w-0 bg-white px-3 py-3">
              <dt className="text-xs font-medium text-[#78716C]">{stat.label}</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-[#1C1917]">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {notice && <p role="status" className="break-all border border-[#E5E0DB] bg-[#FAFAF9] px-4 py-3 text-sm text-[#1C1917]">{notice}</p>}

      {/* Registry Qualifications */}
      <section>
        <SectionHeader title="Registry Qualifications" helper="Recorded on your technician registry entry. These are separate from course certificates." />
        {qualificationRows.length === 0 ? (
          <div className="border border-[#E5E0DB] bg-white">
            <EmptyState icon={ShieldCheck} title="No qualifications recorded" description="Qualifications appear here once they are added to your registry record." />
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
            {qualificationRows.map(item => (
              <li key={`${item.name}-${item.expiryDate}`} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 font-medium text-[#1C1917]">{item.name}</p>
                  {item.state === 'expired' ? <StatusBadge status="rejected" label="Expired" />
                    : item.state === 'expiring' ? <StatusBadge status="pending" label="Expiring Soon" />
                      : item.state === 'valid' ? <StatusBadge status="approved" label="Valid" />
                        : <StatusBadge status="inactive" label={item.status.charAt(0).toUpperCase() + item.status.slice(1)} />}
                </div>
                <DetailList
                  className="mt-3"
                  items={[{ label: 'Expires', value: item.expiryDate ? formatDate(item.expiryDate) : 'No expiry date', mono: Boolean(item.expiryDate) }]}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Course Certificates */}
      <section>
        <SectionHeader title="Course Certificates" helper="Issued after you pass a course exam and your trainer requests the certificate." />
        {issuedCerts.length === 0 && pendingCerts.length === 0 ? (
          <div className="border border-[#E5E0DB] bg-white">
            <EmptyState
              icon={Award}
              title="No certificates yet"
              description="Pass a course exam in the Learning Hub. Your trainer then requests your certificate."
              action={<Link href="/learn" className={SECONDARY_BUTTON}>Open Learning Hub</Link>}
            />
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
            {pendingCerts.map(item => (
              <li key={item.examSubmissionId} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 font-medium text-[#1C1917]">{item.courseTitle}</p>
                  <StatusBadge status="pending" label="Pending" />
                </div>
                <p className="mt-1 text-sm text-[#78716C]">{item.next}</p>
                {item.score !== undefined && (
                  <DetailList className="mt-3" items={[{ label: 'Exam Score', value: `${item.score}%`, mono: true }]} />
                )}
              </li>
            ))}
            {issuedCerts.map(cert => {
              const issueDate = cert.issuedAt ?? cert.submittedAt;
              const expiry = storedCertificateExpiry({ issuedAt: issueDate, expiresAt: cert.expiresAt });
              const daysLeft = Math.ceil((expiry.getTime() - nowRef) / DAY);
              const isRevoked = Boolean(cert.revokedAt);
              const isExpired = isRevoked || daysLeft <= 0;
              const isExpiringSoon = daysLeft > 0 && daysLeft <= 90;
              return (
                <li key={cert.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 font-medium text-[#1C1917]">{cert.courseTitle}</p>
                    {isRevoked ? <StatusBadge status="rejected" label="Revoked" />
                      : isExpired ? <StatusBadge status="rejected" label="Expired" />
                        : isExpiringSoon ? <StatusBadge status="pending" label="Expiring Soon" />
                          : <StatusBadge status="approved" label="Valid" />}
                  </div>
                  <DetailList
                    className="mt-3"
                    columns={3}
                    items={[
                      { label: 'Certificate No.', value: cert.certificateNumber, mono: true },
                      { label: 'Issued', value: formatDate(issueDate), mono: true },
                      { label: 'Expires', value: formatDate(expiry.toISOString()), mono: true },
                    ]}
                  />
                  {cert.verificationUrl && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={cert.verificationUrl} target="_blank" rel="noreferrer" className={SECONDARY_BUTTON}>View</a>
                      <button type="button" onClick={() => void copyProofLink(cert.verificationUrl!)} className={SECONDARY_BUTTON}>Share</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Training History */}
      <section>
        <SectionHeader title="Training History" helper="Courses you have completed with an issued certificate." />
        {issuedCerts.length === 0 ? (
          <div className="border border-[#E5E0DB] bg-white">
            <EmptyState
              icon={BookOpen}
              title="No completed training yet"
              description={pendingCerts.length > 0 ? 'A passed course appears here once its certificate is issued.' : 'Completed courses appear here.'}
              action={<Link href="/learn" className={SECONDARY_BUTTON}>Browse Courses</Link>}
            />
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E0DB] border border-[#E5E0DB] bg-white">
            {issuedCerts.map(r => (
              <li key={r.id} className="p-4">
                <p className="font-medium text-[#1C1917]">{r.courseTitle}</p>
                <DetailList
                  className="mt-3"
                  columns={3}
                  items={[
                    { label: 'Trainer', value: r.trainerName },
                    { label: 'Exam Date', value: r.examDate, mono: true },
                    { label: 'Score', value: `${r.overallScore}%`, mono: true },
                  ]}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Documents */}
      {session?.role === 'technician' && <CertificationDocumentsPanel />}
    </div>
  );
}

const SECONDARY_BUTTON =
  'inline-flex h-8 items-center justify-center border border-[#E5E0DB] bg-white px-3 text-sm font-semibold text-[#44403C] transition-colors hover:border-[#1C1917] hover:bg-[#FAFAF9]';

function SectionHeader({ title, helper, action }: { title: string; helper?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-[#1C1917]">{title}</h2>
        {helper && <p className="mt-0.5 text-sm text-[#57534E]">{helper}</p>}
      </div>
      {action}
    </div>
  );
}

function ScoreCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-[#E5E0DB] bg-[#FAFAF9] p-4">
      <p className="text-xs font-semibold text-[#57534E]">{label}</p>
      <p className="mt-2 text-sm font-semibold text-[#1C1917]">{value}</p>
    </div>
  );
}
