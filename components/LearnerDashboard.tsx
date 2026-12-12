'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCourses, useExamSubmissions, type ExamSubmission } from '@/lib/platformStore';
import { useCertificateRequests, useCourseProgress } from '@/lib/api';
import { certificateProgress } from '@/lib/certificate-progress';
import { courseToContinue } from '@/lib/course-journey';
import type { UserSession } from '@/lib/session-types';
import { FOCUS_RING } from '@/components/dashboard/DashboardCard';
import DashboardEventsCalendar from '@/components/dashboard/DashboardEventsCalendar';

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-ZW', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
}

function statusLabel(submission: ExamSubmission) {
  if (submission.status === 'pending') return 'Awaiting review';
  return submission.passed ? 'Passed' : 'Needs another attempt';
}

function statusClasses(submission: ExamSubmission) {
  if (submission.status === 'pending') return 'border border-[#B45309]/40 bg-[#FEF3C7] text-[#78350F]';
  return submission.passed ? 'border border-[#5A7D5A]/40 bg-[#EEF3EE] text-[#2F4A2F]' : 'border border-red-300 bg-red-50 text-red-800';
}

export default function LearnerDashboard({ session, children }: { session: UserSession; children?: ReactNode }) {
  const { data: courses, error: coursesError } = useCourses();
  const { data: submissions, error: submissionsError } = useExamSubmissions();
  const { data: progress } = useCourseProgress();
  const { data: certificateRequests } = useCertificateRequests();

  const approvedCourses = (courses ?? []).filter(course => course.status === 'approved');
  const learnerSubmissions = submissions ?? [];
  const recentSubmissions = [...learnerSubmissions]
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 3);
  const next = courseToContinue(approvedCourses, progress ?? []);

  return (
    <section className="space-y-5" aria-labelledby="learner-overview-title">
      <div className="rounded-lg border border-[#E5E0DB] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 id="learner-overview-title" className="text-xl font-semibold text-[#1C1917]">Welcome Back, {session.name}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-[#44403C]">
              {next ? <>{next.begun ? 'Pick up where you left off in ' : 'Up next: '}<span className="font-semibold text-[#1C1917]">{next.course.title}</span>.</> : 'You have finished the modules in every available course. Check your exam results below.'}
            </p>
          </div>
          {next && (
            <Link href={`/learn/${next.course.id}`} className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#92400E] ${FOCUS_RING}`}>
              {next.begun ? 'Continue Learning' : 'Start Learning'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {(coursesError || submissionsError) && (
        <p role="alert" className="text-sm text-red-800">Some learner summary data could not be loaded. Your course list is still available below.</p>
      )}

      <div id="available-courses" className="scroll-mt-4 space-y-3">
        <h2 className="text-base font-semibold text-[#1C1917]">Your Courses</h2>
        {children}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="rounded-lg border border-[#E5E0DB] bg-white p-5" aria-labelledby="recent-assessments-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="recent-assessments-title" className="text-base font-semibold text-[#1C1917]">Recent Exams</h2>
            <span className="text-xs font-medium text-[#57534E]">{learnerSubmissions.length} total</span>
          </div>
          {recentSubmissions.length === 0 ? (
            <p className="mt-4 text-sm text-[#57534E]">No exams submitted yet. Finish a course&apos;s modules to unlock its exam.</p>
          ) : (
            <div className="mt-4 divide-y divide-[#E5E0DB]">
              {recentSubmissions.map(submission => (
                <div key={submission.id} className="flex flex-col gap-2 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1C1917]">{submission.courseTitle}</p>
                    <p className="mt-1 text-xs text-[#57534E]">Submitted {formatDate(submission.submittedAt)}{submission.score !== undefined ? `, ${submission.score}%` : ''}</p>
                    {submission.status === 'graded' && submission.passed && certificateRequests && (
                      <p className="mt-1 text-xs font-medium text-[#44403C]">{certificateProgress(submission, certificateRequests)}</p>
                    )}
                  </div>
                  <span className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClasses(submission)}`}>
                    {statusLabel(submission)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-[#E5E0DB] bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-base font-semibold text-[#1C1917]">How It Works</h2>
            <CheckCircle2 className="h-5 w-5 text-[#5A7D5A]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-sm leading-6 text-[#44403C]">Finish the modules, pass the exam, and your trainer requests your certificate. HEVACRAZ then reviews and issues it.</p>
          <Link href="/certifications" className={`mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#B45309] hover:underline ${FOCUS_RING}`}>
            View Certifications <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <DashboardEventsCalendar />
    </section>
  );
}
