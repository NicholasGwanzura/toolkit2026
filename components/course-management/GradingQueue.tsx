'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Clock, Search } from 'lucide-react';
import { Button } from '@/components/base/buttons/button';
import { Pagination } from '@/components/base/pagination/pagination';
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control';
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@/components/base/table/table';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useAuth } from '@/lib/auth';
import { gradeExamSubmission, resetExamAttempts, useCourses, useExamSubmissions } from '@/lib/api';
import { MAX_EXAM_ATTEMPTS, countedAttempts } from '@/lib/exam';
import type { ExamSubmission } from '@/lib/platformStore';
import { Dialog } from './Dialog';
import { controlClass } from '@/components/ui/field-styles';

const PAGE_SIZE = 10;
type Filter = 'pending' | 'graded' | 'all';
const formatDate = (iso: string) => new Intl.DateTimeFormat('en-ZW', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

export function GradingQueue() {
  const { data: submissions, error, isLoading } = useExamSubmissions();
  const { data: courses } = useCourses();
  const [filter, setFilter] = useState<Filter>('pending');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<ExamSubmission | null>(null);
  const { user } = useAuth();

  const passMarks = useMemo(() => new Map((courses ?? []).map((course) => [course.id, course.passMark])), [courses]);
  const mine = useMemo(() => (submissions ?? []).filter((item) => passMarks.has(item.courseId)), [submissions, passMarks]);
  const counts = useMemo(() => ({ pending: mine.filter((s) => s.status === 'pending').length, graded: mine.filter((s) => s.status === 'graded').length, all: mine.length }), [mine]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return mine
      .filter((item) => filter === 'all' || item.status === filter)
      .filter((item) => !term || `${item.studentName} ${item.courseTitle}`.toLowerCase().includes(term))
      // Oldest waiting first, so nobody is left until last. Graded work shows newest first.
      .sort((a, b) => (filter === 'graded' ? new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime() : new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()));
  }, [mine, filter, search]);

  /** Has this learner run out of attempts on this course, with no pass and nothing waiting? */
  const outOfAttempts = (item: ExamSubmission) => {
    const theirs = mine.filter((s) => s.studentId === item.studentId && s.courseId === item.courseId);
    if (theirs.some((s) => s.passed === true || s.status === 'pending')) return false;
    return countedAttempts(theirs, item.attemptsResetAt).length >= MAX_EXAM_ATTEMPTS;
  };

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  if (error) return <p role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">Could not load exam submissions: {error.message}</p>;
  if (isLoading || !submissions) return <p className="p-4 text-sm text-[#78716C]">Loading submissions…</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl aria-label="Filter submissions" selectedKeys={[filter]} onSelectionChange={(keys) => { const next = [...keys][0] as Filter | undefined; if (next) { setFilter(next); setPage(1); } }}>
          <SegmentedControlItem id="pending">To Grade {counts.pending}</SegmentedControlItem>
          <SegmentedControlItem id="graded">Graded {counts.graded}</SegmentedControlItem>
          <SegmentedControlItem id="all">All {counts.all}</SegmentedControlItem>
        </SegmentedControl>
        <label className="relative block sm:w-64">
          <span className="sr-only">Search by learner or course</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A29E]" aria-hidden="true" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search learner or course" className={controlClass('input', { size: 'sm', className: 'pl-9 pr-3' })} />
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D6D3D1] bg-[#FAFAF9] px-6 py-12 text-center">
          <ClipboardCheck className="mx-auto h-9 w-9 text-[#A8A29E]" aria-hidden="true" />
          <p className="mt-3 font-semibold text-[#1C1917]">{filter === 'pending' && counts.pending === 0 ? 'Nothing is waiting to be graded.' : 'No submissions match.'}</p>
          <p className="mt-1 text-sm text-[#57534E]">Learners appear here when they submit an exam for one of your approved courses.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E5E0DB] bg-white">
          <Table aria-label="Exam submissions" onRowAction={(key) => setOpen(rows.find((item) => item.id === String(key)) ?? null)}>
            <TableHeader>
              <TableColumn isRowHeader>Learner</TableColumn>
              <TableColumn>Course</TableColumn>
              <TableColumn>Submitted</TableColumn>
              <TableColumn>Result</TableColumn>
              <TableColumn>{' '}</TableColumn>
            </TableHeader>
            <TableBody>
              {rows.map((item) => (
                <TableRow key={item.id} id={item.id} textValue={`${item.studentName}, ${item.courseTitle}`} className="cursor-pointer hover:bg-[#FAFAF9]">
                  <TableCell><span className="font-semibold text-[#1C1917]">{item.studentName}</span></TableCell>
                  <TableCell><span className="block max-w-xs truncate text-sm text-[#44403C]">{item.courseTitle}</span></TableCell>
                  <TableCell><span className="whitespace-nowrap text-xs text-[#57534E]">{formatDate(item.submittedAt)}</span></TableCell>
                  <TableCell>
                    {item.status === 'graded'
                      ? <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${item.passed ? 'text-[#2F4A2F]' : 'text-red-700'}`}><CheckCircle2 className="h-4 w-4" aria-hidden="true" />{item.score}%, {item.passed ? 'passed' : outOfAttempts(item) ? 'not passed, attempts used' : 'not passed'}</span>
                      : <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700"><Clock className="h-4 w-4" aria-hidden="true" />Waiting</span>}
                  </TableCell>
                  <TableCell><span className="text-sm font-semibold text-[#B45309]">{item.status === 'graded' ? 'View' : 'Grade'}</span></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {pageCount > 1 && <div className="border-t border-[#E5E0DB] p-3"><Pagination page={current} totalPages={pageCount} onChange={setPage} aria-label="Submission pages" /></div>}
        </div>
      )}

      {open && <GradeDialog submission={open} passMark={passMarks.get(open.courseId) ?? 70} canGrade={user?.role !== 'org_admin'} canReset={outOfAttempts(open)} onClose={() => setOpen(null)} />}
    </div>
  );
}

function GradeDialog({ submission, passMark, canGrade, canReset, onClose }: { submission: ExamSubmission; passMark: number; canGrade: boolean; canReset: boolean; onClose: () => void }) {
  const alreadyGraded = submission.status === 'graded';
  const locked = alreadyGraded || !canGrade;
  const [confirmGrade, setConfirmGrade] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [score, setScore] = useState(String(submission.score ?? ''));
  const [feedback, setFeedback] = useState(submission.feedback ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const numeric = Number(score);
  const valid = score.trim() !== '' && Number.isFinite(numeric) && numeric >= 0 && numeric <= 100;
  const passed = valid && numeric >= passMark;

  const reset = async () => {
    setBusy(true);
    setError('');
    try {
      await resetExamAttempts(submission.courseId, submission.studentId);
      setResetDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not give more attempts.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setConfirmGrade(false);
    if (!valid) return;
    setBusy(true);
    setError('');
    try {
      await gradeExamSubmission(submission.id, { score: numeric, passed, feedback: feedback.trim() });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the grade.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog isOpen onOpenChange={(isOpen) => { if (!isOpen) onClose(); }} size="lg" title={submission.studentName} description={`${submission.courseTitle}. Submitted ${formatDate(submission.submittedAt)}.`}>
      <div className="space-y-5">
        <section aria-label="Answers" className="space-y-2">
          <h3 className="text-sm font-semibold text-[#1C1917]">Answers ({submission.answers.length})</h3>
          {submission.answers.map((entry, index) => (
            <div key={index} className={`rounded-lg border p-3 ${entry.correct === true ? 'border-[#5A7D5A]/30 bg-[#EEF3EE]' : entry.correct === false ? 'border-red-200 bg-red-50' : 'border-[#E5E0DB] bg-[#FAFAF9]'}`}>
              <p className="text-sm font-semibold text-[#1C1917]">{index + 1}. {entry.question}</p>
              {entry.correct != null && <p className={`text-xs font-semibold ${entry.correct ? 'text-[#2F4A2F]' : 'text-red-700'}`}>{entry.correct ? 'Correct' : 'Incorrect'}</p>}
              <p className="mt-1 whitespace-pre-line text-sm text-[#44403C]">{entry.answer}</p>
            </div>
          ))}
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="grade-score" className="block text-sm font-medium text-[#1C1917]">Score (0 to 100)</label>
            <input id="grade-score" type="number" inputMode="decimal" min={0} max={100} value={score} disabled={locked} onChange={(e) => setScore(e.target.value)} className={controlClass('input')} />
          </div>
          <div>
            <p className="text-sm font-medium text-[#1C1917]">Result (pass mark {passMark}%)</p>
            <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${!valid ? 'bg-[#F5F5F4] text-[#78716C]' : passed ? 'bg-[#EEF3EE] text-[#2F4A2F]' : 'bg-red-50 text-red-700'}`}>{!valid ? 'Enter a score' : passed ? 'Pass' : 'Not passed'}</p>
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="grade-feedback" className="block text-sm font-medium text-[#1C1917]">Feedback for the learner</label>
          <textarea id="grade-feedback" rows={3} value={feedback} disabled={locked} onChange={(e) => setFeedback(e.target.value)} className={controlClass('textarea')} />
        </div>
        {canReset && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
            {resetDone ? (
              <p role="status" className="font-semibold">{submission.studentName} has {MAX_EXAM_ATTEMPTS} new attempts and has been told.</p>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>{submission.studentName} has used all {MAX_EXAM_ATTEMPTS} attempts. Earlier results stay on record.</p>
                <Button variant="secondary" disabled={busy} onClick={() => void reset()}>Give {MAX_EXAM_ATTEMPTS} More Attempts</Button>
              </div>
            )}
          </div>
        )}
        {!canGrade && !alreadyGraded && <p className="text-sm text-[#57534E]">The course&apos;s trainer grades this exam.</p>}
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-[#E5E0DB] pt-4">
          <Button variant="secondary" onClick={onClose}>{locked ? 'Close' : 'Cancel'}</Button>
          {!locked && <Button disabled={!valid || busy} onClick={() => setConfirmGrade(true)}>{busy ? 'Saving…' : 'Save Grade'}</Button>}
        </div>
        {!locked && <p className="text-xs text-[#78716C]">The learner is told their score and result. A grade cannot be changed once saved.</p>}
        <ConfirmModal open={confirmGrade} variant="default" title={`Save ${numeric}% for ${submission.studentName}?`} description={`This is a ${passed ? 'pass' : 'fail'} against the pass mark of ${passMark}%. The learner is told, and the grade cannot be changed afterwards.`} confirmLabel="Save Grade" onConfirm={() => void save()} onCancel={() => setConfirmGrade(false)} />
      </div>
    </Dialog>
  );
}
