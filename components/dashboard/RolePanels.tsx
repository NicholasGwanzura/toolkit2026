'use client';

import Link from 'next/link';
import { Award, BookOpen, CalendarDays, ClipboardCheck, Droplets, GraduationCap } from 'lucide-react';
import { JobTypeLabels, type JobType, type PlannerJob, type RefrigerantLog } from '@/types/index';
import { COC_STATUS_DISPLAY } from '@/lib/certificates';
import { formatDay } from '@/lib/format-date';
import { ArrowRight } from 'lucide-react';
import { TrainingApprovalBadge } from '@/components/training/TrainingApprovalBadge';
import { FOCUS_RING, Panel, PanelEmpty, PanelLoading, StatusPill, type PillTone } from './DashboardCard';

const date = (value: string) => new Date(value).toLocaleDateString('en-GB');
const ROW = 'px-5 py-3 sm:px-6';

const JOB_TONE: Record<string, PillTone> = { scheduled: 'neutral', 'in-progress': 'warning', completed: 'ok', 'follow-up': 'danger' };

export function UpcomingJobsPanel({ jobs, loading }: { jobs: PlannerJob[]; loading: boolean }) {
  return (
    <Panel id="upcoming-schedule" title="Upcoming Schedule" subtitle="Jobs assigned and pending" action={{ href: '/field-operations?tab=planner', label: 'Field Ops' }}>
      {loading ? <PanelLoading label="Loading jobs" className="m-4 h-16" /> : jobs.length === 0 ? (
        <PanelEmpty icon={CalendarDays} action={{ href: '/field-operations?tab=planner', label: 'Open Field Job Planner' }}>No upcoming jobs scheduled.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {jobs.map((job) => (
            <li key={job.id} className={`${ROW} flex flex-wrap items-center justify-between gap-x-4 gap-y-1`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-[#1C1917]">{job.clientName}</p>
                  <StatusPill tone={JOB_TONE[job.status] ?? 'neutral'} className="capitalize">{job.status.replace('-', ' ')}</StatusPill>
                </div>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  {job.location} · {job.refrigerantClass} · {JobTypeLabels[job.jobType]}
                  {job.refrigerantType && <span> · {job.refrigerantType}{job.amount ? ` (${job.amount} kg)` : ''}</span>}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-xs font-semibold text-[#44403C]">{job.scheduledDate}</span>
                <Link href="/field-operations?tab=planner" aria-label={`Open job for ${job.clientName}`} className={`inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline ${FOCUS_RING}`}>
                  Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** "COLD_ROOM" -> "Cold Room", for any type not in the job-type list. */
const plainLabel = (value: string) => value.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
/** A long reference shortened to its last 8 characters; the full value stays in the title. */
const shortRef = (value: string) => (value.length > 9 ? `…${value.slice(-8)}` : value);

type CocRow = { id: string; clientName: string; equipmentType: string; status: keyof typeof COC_STATUS_DISPLAY; certificateNumber?: string | null; submittedAt: string };

/** A request is not a certificate until an administrator approves it. */
export function CocRequestsPanel({ requests, awaiting, approved, loading }: { requests: CocRow[]; awaiting: number; approved: number; loading: boolean }) {
  return (
    <Panel id="coc-requests" title="CoC Requests" subtitle={`${awaiting} awaiting review · ${approved} approved`} action={{ href: '/jobs/request-coc', label: 'Request CoC' }}>
      {loading ? <PanelLoading label="Loading CoC requests" className="m-4 h-16" /> : requests.length === 0 ? (
        <PanelEmpty icon={Award} action={{ href: '/field-toolkit?tab=installations', label: 'Record an Installation' }}>No CoC requests yet.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {requests.map((coc) => (
            <li key={coc.id} className={`${ROW} flex items-center gap-4`}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#1C1917]">{coc.clientName}</p>
                <p className="truncate text-xs text-[#57534E]">
                  {JobTypeLabels[coc.equipmentType as JobType] ?? plainLabel(coc.equipmentType)}
                  {' · '}
                  <span className="font-mono" title={coc.certificateNumber ?? coc.id}>{shortRef(coc.certificateNumber ?? coc.id)}</span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <span className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold ${COC_STATUS_DISPLAY[coc.status].style}`}>{COC_STATUS_DISPLAY[coc.status].label}</span>
                <p className="mt-1 text-xs text-[#57534E]">Sent <span className="font-mono">{formatDay(coc.submittedAt)}</span></p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

const ACTION_TONE: Record<string, PillTone> = { Charge: 'neutral', Recovery: 'ok', 'Leak Repair': 'warning' };

export function RefrigerantActivityPanel({ logs, loading }: { logs: RefrigerantLog[]; loading: boolean }) {
  return (
    <Panel id="refrigerant-activity" title="Refrigerant Activity" subtitle="Recent charges, recoveries and leak repairs" action={{ href: '/field-toolkit?tab=register', label: 'Field Toolkit' }}>
      {loading ? <PanelLoading label="Loading refrigerant logs" className="m-4 h-16" /> : logs.length === 0 ? (
        <PanelEmpty icon={Droplets} action={{ href: '/field-toolkit?tab=register', label: 'Log Refrigerant Action' }}>No refrigerant logs recorded yet.</PanelEmpty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem]">
            <thead>
              <tr className="border-b border-[#E5E0DB] bg-[#FAFAF9]">
                {['Client', 'Refrigerant', 'Action', 'Amount', 'Date'].map((heading) => (
                  <th key={heading} scope="col" className="px-5 py-2.5 text-left text-xs font-semibold text-[#44403C] sm:px-6">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-[#E5E0DB] last:border-0">
                  <td className="px-5 py-3 text-sm font-medium text-[#1C1917] sm:px-6">{log.clientName}</td>
                  <td className="px-5 py-3 text-sm text-[#44403C] sm:px-6">{log.refrigerantType}</td>
                  <td className="px-5 py-3 sm:px-6">
                    <StatusPill tone={ACTION_TONE[log.actionType] ?? 'neutral'}>{log.actionType}</StatusPill>
                    {log.firstCharge && <StatusPill tone="ok" className="ml-1.5">First-time charge</StatusPill>}
                  </td>
                  <td className="px-5 py-3 text-sm text-[#44403C] sm:px-6">{log.amount} kg</td>
                  <td className="px-5 py-3 text-xs text-[#57534E] sm:px-6">{date(log.timestamp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

type Submission = { id: string; studentName: string; courseTitle: string; submittedAt: string };

export function GradingQueuePanel({ pending, loading }: { pending: Submission[]; loading: boolean }) {
  return (
    <Panel id="grading-queue" title="Grading Queue" subtitle="Student exam submissions awaiting review" action={{ href: '/learn/manage?tab=grading', label: 'Grade' }}>
      {loading ? <PanelLoading label="Loading submissions" className="m-4 h-16" /> : pending.length === 0 ? (
        <PanelEmpty icon={ClipboardCheck}>No submissions awaiting grading.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {pending.slice(0, 5).map((sub) => (
            <li key={sub.id}>
              <Link href="/learn/manage?tab=grading" className={`${ROW} flex min-h-14 items-center justify-between gap-4 hover:bg-[#FAFAF9] ${FOCUS_RING}`}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[#1C1917]">{sub.studentName}</span>
                  <span className="block text-xs text-[#57534E]">{sub.courseTitle}</span>
                </span>
                <span className="shrink-0 text-xs text-[#57534E]">{date(sub.submittedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

type TrainerCourse = { id: string; title: string; status: string };
type CourseStat = { courseId: string; enrolled: number; passRate: number | null; learnersPassed: number; learnersGraded: number };

const COURSE_STATUS: Record<string, { label: string; tone: PillTone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  pending_nou: { label: 'Awaiting admin approval', tone: 'warning' },
  approved: { label: 'Approved', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export function TrainerCoursesPanel({ courses, stats, loading }: { courses: TrainerCourse[]; stats: CourseStat[] | undefined; loading: boolean }) {
  return (
    <Panel id="my-authored-courses" title="My Courses" subtitle="Authored courses and approval status" action={{ href: '/learn/manage', label: 'Manage' }}>
      {loading ? <PanelLoading label="Loading courses" className="m-4 h-16" /> : courses.length === 0 ? (
        <PanelEmpty icon={BookOpen} action={{ href: '/learn/manage', label: 'Create a Course' }}>No courses created yet.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {courses.slice(0, 5).map((course) => {
            const stat = course.status === 'approved' ? stats?.find((entry) => entry.courseId === course.id) : undefined;
            const status = COURSE_STATUS[course.status] ?? { label: course.status, tone: 'neutral' as PillTone };
            return (
              <li key={course.id} className={`${ROW} flex items-center justify-between gap-4`}>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1C1917]">{course.title}</p>
                  {stat && (
                    <p className="mt-0.5 text-xs text-[#57534E]">
                      {stat.enrolled} enrolled
                      {stat.passRate !== null ? ` · ${stat.passRate}% pass rate (${stat.learnersPassed}/${stat.learnersGraded})` : ' · no graded exams yet'}
                    </p>
                  )}
                </div>
                <StatusPill tone={status.tone}>{status.label}</StatusPill>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

type TrainingSession = { id: string; title: string; venue: string; startDate: string; seatsRemaining: number; seats: number; status?: string };

export function TrainingSessionsPanel({ sessions, loading }: { sessions: TrainingSession[]; loading: boolean }) {
  return (
    <Panel id="training-sessions" title="Training Sessions" subtitle="Your upcoming and past sessions" action={{ href: '/events', label: 'Open Calendar' }}>
      {loading ? <PanelLoading label="Loading sessions" className="m-4 h-16" /> : sessions.length === 0 ? (
        <PanelEmpty icon={GraduationCap}>No training sessions scheduled.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {sessions.slice(0, 5).map((item) => (
            <li key={item.id} className={ROW}>
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-semibold text-[#1C1917]">{item.title}</p>
                {item.status && <TrainingApprovalBadge status={item.status} />}
              </div>
              <p className="mt-0.5 text-xs text-[#57534E]">{item.venue} · {date(item.startDate)} · {item.seatsRemaining}/{item.seats} seats left</p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

type AvailableCourse = { id: string; title: string; description?: string };

export function AvailableCoursesPanel({ courses, loading }: { courses: AvailableCourse[]; loading: boolean }) {
  return (
    <Panel id="available-courses" title="Available Courses" subtitle="Approved courses open for enrolment" action={{ href: '/learn', label: 'Browse All' }}>
      {loading ? <PanelLoading label="Loading courses" className="m-4 h-16" /> : courses.length === 0 ? (
        <PanelEmpty icon={BookOpen}>No courses available yet. Check back soon.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-[#E5E0DB]">
          {courses.slice(0, 5).map((course) => (
            <li key={course.id} className={`${ROW} flex items-center justify-between gap-4`}>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#1C1917]">{course.title}</p>
                {course.description && <p className="mt-0.5 line-clamp-1 text-xs text-[#57534E]">{course.description}</p>}
              </div>
              <Link href={`/learn/${course.id}`} aria-label={`Open ${course.title}`} className={`inline-flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline ${FOCUS_RING}`}>
                Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
