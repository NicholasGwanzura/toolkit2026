"use client";

import { STUDENT_ID_FIELD } from '@/lib/student-id';
import type { ApplicationCounts } from '@/lib/application-counts';
import type { ReportRange, ReportingSummary } from '@/lib/reporting-summary';
import type { CompliancePeriod, ComplianceSummary } from '@/lib/compliance-stats';
import { technicianQueryString } from '@/lib/technician-query';
import type { Paged } from '@/lib/paging';
import { handleUnauthorized } from '@/lib/session-expiry';
import useSWR, { mutate } from 'swr';
import useSWRInfinite from 'swr/infinite';
import { KYC_DOC_TYPES, kycFieldName, type KycDocType } from '@/lib/supplier-kyc';
import type { SiteVisitView } from '@/lib/site-visits';
import type {
  ManagedCourse,
  CourseAttachment,
  ExamSubmission,
  SupplierReorder,
  TechnicianVerification,
  VerificationMethod,
} from '@/lib/platformStore';
import type {
  Technician,
  SupplierRegistration,
  SupplierComplianceApplication,
  SupplierLedgerEntry,
  RegistrationApplication,
  StudentApplication,
  TechnicianApplication,
  RefrigerantLog,
  GasUsageByJobTypeResponse,
  PlannerJob,
  EquipmentRecord,
  TrainingSession,
  TrainerCertificateRequest,
  ApprovedSupplier,
  Refrigerant,
  RefrigerantListResponse,
  WhatGasSyncLog,
	  RefrigerantAnalytics,
	  Invite,
	  AdminUserRecord,
	  OcrScanRecord,
	  CocRequest,
	  Installation,
	  RewardRedemption,
	  OccupationalAccident,
	  Membership,
	  AuditLogEntry,
	  EmailLogEntry,
	  ContractorApplication,
  ImageRecord,
} from '@/types/index';
import type { TechnicianRewardSummary } from '@/lib/server/rewards';
import type { LearnerQuestion, SubmittedAnswer, ModuleFeedback } from '@/lib/exam';
import type { NameplateAiSuggestion } from '@/lib/nameplate-ai';

/** An error from the API that keeps the HTTP status, so callers can tell "try again later" from "this was refused". */
export class ApiError extends Error {
  status: number;
  /** A short machine-readable reason some routes add, and any extra detail they return. */
  code?: string;
  data?: Record<string, unknown>;
  constructor(message: string, status: number, data?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.code = typeof data?.code === 'string' ? data.code : undefined;
  }
}

/** Revalidates a list's plain and paged/filtered cache entries (`/api/x` and `/api/x?page=2&...`). */
async function revalidateList(path: string) {
  await mutate((key) => typeof key === 'string' && (key === path || key.startsWith(`${path}?`)));
  // The admin tab badges count open applications, so they change whenever an application does.
  if (path.endsWith('-applications')) {
    await mutate('/api/admin/application-counts');
    await mutate('/api/nou/application-counts');
  }
}

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: 'include' });
  if (!res.ok) {
    if (res.status === 401) void handleUnauthorized();
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

async function post<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new ApiError(data.error ?? `Request failed: ${res.status}`, res.status, data as Record<string, unknown>);
  }
  return res.json() as Promise<T>;
}

async function sendJson<T>(method: 'PATCH' | 'PUT', url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(data.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const patch = <T,>(url: string, body: unknown) => sendJson<T>('PATCH', url, body);
const put = <T,>(url: string, body: unknown) => sendJson<T>('PUT', url, body);

async function del<T>(url: string): Promise<T> {
  const res = await fetch(url, { method: 'DELETE', credentials: 'include' });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(data.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------

export function useCourses(enabled = true) {
  return useSWR<ManagedCourse[]>(enabled ? '/api/courses' : null, fetcher);
}

export function useCourse(id: string | undefined) {
  return useSWR<ManagedCourse>(id ? `/api/courses/${id}` : null, fetcher);
}

export async function createCourse(
  body: Omit<ManagedCourse, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'passMark' | 'cpdCredits' | 'examQuestionCount' | 'examQuestions'> &
    Partial<Pick<ManagedCourse, 'passMark' | 'cpdCredits'>>
): Promise<ManagedCourse> {
  const result = await post<ManagedCourse>('/api/courses', body);
  await mutate('/api/courses');
  return result;
}

export async function updateCourse(
  id: string,
  body: Partial<Pick<ManagedCourse, 'title' | 'description' | 'modules' | 'passMark' | 'cpdCredits' | 'examQuestions'>>
): Promise<ManagedCourse> {
  const result = await patch<ManagedCourse>(`/api/courses/${id}`, body);
  await mutate('/api/courses');
  await mutate(`/api/courses/${id}`);
  return result;
}

export async function deleteCourse(id: string): Promise<void> {
  await del<{ deleted: true }>(`/api/courses/${id}`);
  await mutate('/api/courses');
  await mutate(`/api/courses/${id}`, undefined, { revalidate: false });
}

export async function submitCourse(id: string): Promise<ManagedCourse> {
  const result = await post<ManagedCourse>(`/api/courses/${id}/submit`);
  await mutate('/api/courses');
  await mutate(`/api/courses/${id}`);
  return result;
}

export async function approveCourse(id: string, reason?: string): Promise<ManagedCourse> {
  const result = await post<ManagedCourse>(`/api/courses/${id}/approve`, reason ? { reason } : undefined);
  await mutate('/api/courses');
  await mutate(`/api/courses/${id}`);
  return result;
}

export async function rejectCourse(id: string, reason: string): Promise<ManagedCourse> {
  const result = await post<ManagedCourse>(`/api/courses/${id}/reject`, { reason });
  await mutate('/api/courses');
  await mutate(`/api/courses/${id}`);
  return result;
}

export async function enrollInCourse(courseId: string): Promise<void> {
  await post(`/api/courses/${courseId}/enroll`);
  await mutate('/api/enrollments');
}

export function useEnrollments(enabled = true) {
  return useSWR<Array<{ courseId: string; enrolledAt: string }>>(enabled ? '/api/enrollments' : null, fetcher);
}

export async function unpublishCourse(id: string, reason: string): Promise<ManagedCourse> {
  const result = await post<ManagedCourse>(`/api/courses/${id}/unpublish`, { reason });
  await mutate('/api/courses');
  await mutate(`/api/courses/${id}`);
  return result;
}

export async function uploadCourseMaterial(
  courseId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<CourseAttachment> {
  const { uploadUrl, r2Key } = await post<{ uploadUrl: string; r2Key: string }>(
    `/api/courses/${courseId}/materials/upload-url`,
    { fileName: file.name, fileType: file.type || 'application/octet-stream', sizeBytes: file.size }
  );

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed: ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(file);
  });

  return {
    id: crypto.randomUUID(),
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    r2Key,
    uploadedAt: new Date().toISOString(),
  };
}

export async function getCourseMaterialDownloadUrl(courseId: string, r2Key: string): Promise<string> {
  const { downloadUrl } = await post<{ downloadUrl: string }>(`/api/courses/${courseId}/materials/download-url`, { r2Key });
  return downloadUrl;
}

export async function deleteCourseMaterial(courseId: string, r2Key: string): Promise<void> {
  await post(`/api/courses/${courseId}/materials/delete`, { r2Key });
}

// ---------------------------------------------------------------------------
// Exam submissions
// ---------------------------------------------------------------------------

export interface CourseExamState {
  courseId: string;
  courseTitle: string;
  passMark: number;
  hasExam: boolean;
  /** Every module is ticked off, which is what opens the exam. */
  modulesComplete: boolean;
  maxAttempts: number;
  attemptsLeft: number;
  passed: boolean;
  waitingForGrading: boolean;
  last?: { status: 'pending' | 'graded'; score?: number; passed?: boolean; feedback?: string };
  canAttempt: boolean;
  /** The questions, without the answer key. Empty unless an attempt can be made. */
  questions: LearnerQuestion[];
}

export interface CourseExamResult {
  submissionId: string;
  byModule?: ModuleFeedback[];
  status: 'graded' | 'pending';
  score?: number;
  passed?: boolean;
  passMark: number;
  needsTrainer: boolean;
}

/** The exam for a course the learner has started: the questions, and where they stand with their attempts. */
export function useCourseExam(courseId: string, enabled = true) {
  return useSWR<CourseExamState>(enabled ? `/api/courses/${courseId}/exam` : null, fetcher);
}

export async function submitCourseExam(courseId: string, answers: SubmittedAnswer[]): Promise<CourseExamResult> {
  const result = await post<CourseExamResult>(`/api/courses/${courseId}/exam`, { answers });
  await mutate(`/api/courses/${courseId}/exam`);
  await mutate('/api/exam-submissions');
  return result;
}

export async function resetExamAttempts(courseId: string, studentId: string): Promise<void> {
  await post(`/api/courses/${courseId}/exam/reset`, { studentId });
  await mutate('/api/exam-submissions');
}

export function useExamSubmissions(enabled = true) {
  return useSWR<ExamSubmission[]>(enabled ? '/api/exam-submissions' : null, fetcher);
}

export async function gradeExamSubmission(
  id: string,
  body: { score: number; passed?: boolean; feedback: string }
): Promise<ExamSubmission> {
  const result = await post<ExamSubmission>(`/api/exam-submissions/${id}/grade`, body);
  await mutate('/api/exam-submissions');
  return result;
}

// ---------------------------------------------------------------------------
// Supplier reorders
// ---------------------------------------------------------------------------

export function useReorders(enabled = true) {
  return useSWR<SupplierReorder[]>(enabled ? '/api/supplier-reorders' : null, fetcher);
}

export async function createReorder(
  body: Pick<SupplierReorder, 'gasType' | 'quantityKg' | 'purpose' | 'supplierNotes'> & { reorderType?: SupplierReorder['reorderType'] }
): Promise<SupplierReorder> {
  const result = await post<SupplierReorder>('/api/supplier-reorders', body);
  await mutate('/api/supplier-reorders');
  return result;
}

export async function hevacrazApproveReorder(id: string, reason?: string): Promise<SupplierReorder> {
  const result = await post<SupplierReorder>(`/api/supplier-reorders/${id}/hevacraz-approve`, reason ? { reason } : undefined);
  await mutate('/api/supplier-reorders');
  return result;
}

export async function hevacrazRejectReorder(id: string, reason: string): Promise<SupplierReorder> {
  const result = await post<SupplierReorder>(`/api/supplier-reorders/${id}/hevacraz-reject`, { reason });
  await mutate('/api/supplier-reorders');
  return result;
}

export async function nouApproveReorder(id: string, reason?: string): Promise<SupplierReorder> {
  const result = await post<SupplierReorder>(`/api/supplier-reorders/${id}/nou-approve`, reason ? { reason } : undefined);
  await mutate('/api/supplier-reorders');
  return result;
}

export async function nouRejectReorder(id: string, reason: string): Promise<SupplierReorder> {
  const result = await post<SupplierReorder>(`/api/supplier-reorders/${id}/nou-reject`, { reason });
  await mutate('/api/supplier-reorders');
  return result;
}

// ---------------------------------------------------------------------------
// Technician verifications
// ---------------------------------------------------------------------------

export function useVerifications(enabled = true) {
  return useSWR<TechnicianVerification[]>(enabled ? '/api/technician-verifications' : null, fetcher);
}

export interface VerifyTechnicianResult {
  technician: Technician | null;
  result: import('@/lib/platformStore').VerificationResult;
  verification: TechnicianVerification;
}

export async function verifyTechnician(body: {
  method: VerificationMethod;
  query: string;
  /** Required for a name check: the exact record picked from the search results. */
  technicianId?: string;
}): Promise<VerifyTechnicianResult> {
  const result = await post<VerifyTechnicianResult>('/api/technician-verifications', body);
  await mutate('/api/technician-verifications');
  return result;
}

// ---------------------------------------------------------------------------
// Technicians
// ---------------------------------------------------------------------------

export function useTechnicians(q?: string, enabled = true) {
  const url = q ? `/api/technicians?q=${encodeURIComponent(q)}` : '/api/technicians';
  return useSWR<Technician[]>(enabled ? url : null, fetcher);
}

export interface TechnicianFilterInput {
  search?: string;
  province?: string;
  district?: string;
  specialization?: string;
  skills?: string;
  status?: string;
  employment?: string;
  certification?: string;
  membershipStatus?: string;
}

export interface TechnicianPageSummary {
  total: number;
  active: number;
  employed: number;
  provinces: number;
  towns: number;
  validCertificates: number;
}

export interface TechnicianPage extends Paged<Technician> {
  /** Counted over every record matching the filters, not just this page. */
  summary: TechnicianPageSummary;
  /** Registry-wide totals per province, ignoring filters. */
  provinceCounts: Array<{ province: string; total: number }>;
}

/** One page of the registry, searched and filtered in the database. */
export function useTechnicianPage(filters: TechnicianFilterInput = {}, page = 1, pageSize = 25, enabled = true) {
  const qs = technicianQueryString({ ...filters, page, pageSize });
  return useSWR<TechnicianPage>(enabled ? `/api/technicians?${qs}` : null, fetcher, { keepPreviousData: true });
}

/** Every record matching the filters (up to the server cap), for exports. */
export function fetchAllTechnicians(filters: TechnicianFilterInput = {}): Promise<Technician[]> {
  const qs = technicianQueryString({ ...filters });
  return fetcher<Technician[]>(`/api/technicians${qs ? `?${qs}` : ''}`);
}

export interface NationalCertificateEntry {
  id: string;
  kind: 'certificate' | 'id_card';
  certificateNumber: string;
  verificationToken: string;
  issuedAt: string;
  expiresAt: string;
  issuedBy: string;
  status: 'valid' | 'expired' | 'revoked' | 'superseded';
  revokedAt: string | null;
  revokedReason: string | null;
  revokedBy: string | null;
  supersededAt: string | null;
}

export interface NationalCertificatesResponse {
  certificate: { current: NationalCertificateEntry | null; history: NationalCertificateEntry[] };
  idCard: { current: NationalCertificateEntry | null; history: NationalCertificateEntry[] };
  blockedReason: string | null;
}

export function useNationalCertificates(technicianId: string | undefined) {
  return useSWR<NationalCertificatesResponse>(technicianId ? `/api/technicians/${technicianId}/national-certificate` : null, fetcher);
}

export function useTechnician(id: string | undefined) {
  return useSWR<Technician>(id ? `/api/technicians/${id}` : null, fetcher);
}

export interface TechnicianDocumentSummary {
  id: string;
  fileName: string;
  fileType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface TechnicianDocumentsResponse {
  documents: TechnicianDocumentSummary[];
  limit: number;
  hint?: string;
}

/** The signed-in technician's own certification documents. */
export function useMyCertificationDocuments(enabled = true) {
  return useSWR<TechnicianDocumentsResponse>(enabled ? '/api/me/certification-documents' : null, fetcher);
}

export async function uploadCertificationDocument(file: File): Promise<TechnicianDocumentSummary> {
  const form = new FormData();
  form.set('file', file);
  const res = await fetch('/api/me/certification-documents', {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(data.error ?? `Upload failed: ${res.status}`);
  }
  await mutate('/api/me/certification-documents');
  return res.json() as Promise<TechnicianDocumentSummary>;
}

export async function removeCertificationDocument(id: string): Promise<void> {
  await del<{ ok: true }>(`/api/me/certification-documents/${id}`);
  await mutate('/api/me/certification-documents');
}

/** Reviewers: documents a technician has uploaded to their registry profile. */
export function useTechnicianCertificationDocuments(technicianId: string | undefined, enabled = true) {
  return useSWR<{ documents: TechnicianDocumentSummary[]; limit: number }>(
    technicianId && enabled ? `/api/technicians/${technicianId}/certification-documents` : null,
    fetcher,
  );
}

export async function updateTechnician(id: string, body: Partial<Technician>): Promise<Technician> {
  const result = await patch<Technician>(`/api/technicians/${id}`, body);
  await revalidateList('/api/technicians');
  await mutate(`/api/technicians/${id}`);
  return result;
}

export async function uploadTechnicianPhoto(id: string, file: File): Promise<Technician> {
  const { uploadUrl, r2Key } = await post<{ uploadUrl: string; r2Key: string }>(
    `/api/technicians/${id}/photo-upload-url`,
    { fileName: file.name, fileType: file.type || 'application/octet-stream', sizeBytes: file.size }
  );

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed: ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(file);
  });

  const result = await patch<Technician>(`/api/technicians/${id}`, { photoKey: r2Key });
  await revalidateList('/api/technicians');
  await mutate(`/api/technicians/${id}`);
  return result;
}

export async function createTechnician(body: Partial<Technician>): Promise<Technician> {
  const result = await post<Technician>('/api/technicians', body);
  await revalidateList('/api/technicians');
  return result;
}

export async function deleteTechnician(id: string): Promise<void> {
  const res = await fetch(`/api/technicians/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(data.error ?? `Request failed: ${res.status}`);
  }
  await revalidateList('/api/technicians');
  await mutate(`/api/technicians/${id}`);
}

// ---------------------------------------------------------------------------
// Supplier applications
// ---------------------------------------------------------------------------

export type SupplierApplicationRecord = SupplierRegistration & {
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  /** Annual import quota in kg set by an administrator; absent until one is set. */
  importQuotaKg?: number;
};

export function useSupplierApplications(enabled = true) {
  return useSWR<SupplierApplicationRecord[]>(enabled ? '/api/supplier-applications' : null, fetcher);
}

/** Sends a supplier registration as a form: the details as JSON plus one file per KYC document. */
async function postSupplierForm(url: string, body: unknown, kycFiles: KycFiles): Promise<SupplierApplicationRecord> {
  const form = new FormData();
  form.set('payload', JSON.stringify(body));
  for (const type of KYC_DOC_TYPES) {
    const file = kycFiles[type];
    if (file) form.set(kycFieldName(type), file);
  }
  const res = await fetch(url, { method: 'POST', credentials: 'include', body: form });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new ApiError(data.error ?? `Request failed: ${res.status}`, res.status, data as Record<string, unknown>);
  }
  return res.json() as Promise<SupplierApplicationRecord>;
}

export type KycFiles = Partial<Record<KycDocType, File>>;

export async function createSupplierApplication(
  body: Omit<SupplierRegistration, 'id' | 'status' | 'submittedAt' | 'registrationNumber'> & { password: string },
  kycFiles: KycFiles,
): Promise<SupplierApplicationRecord> {
  const result = await postSupplierForm('/api/supplier-applications', body, kycFiles);
  await revalidateList('/api/supplier-applications');
  return result;
}

export async function completeInvitedSupplierApplication(
  body: Omit<SupplierRegistration, 'id' | 'status' | 'submittedAt' | 'registrationNumber'>,
  kycFiles: KycFiles,
): Promise<SupplierApplicationRecord> {
  const result = await postSupplierForm('/api/supplier-applications/complete-invite', body, kycFiles);
  await revalidateList('/api/supplier-applications');
  return result;
}

/** HEVACRAZ and NOU: the recorded site visits for a supplier application, latest first. */
export function useSupplierSiteVisits(id: string | null) {
  return useSWR<SiteVisitView[]>(id ? `/api/supplier-applications/${id}/site-visits` : null, fetcher);
}

/** HEVACRAZ: records a site visit. `form` carries visitDate, officerName, outcome, notes and any `files`. */
export async function recordSupplierSiteVisit(id: string, form: FormData): Promise<SiteVisitView> {
  const res = await fetch(`/api/supplier-applications/${id}/site-visits`, { method: 'POST', credentials: 'include', body: form });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new ApiError(data.error ?? `Request failed: ${res.status}`, res.status, data as Record<string, unknown>);
  }
  const visit = await res.json() as SiteVisitView;
  await mutate(`/api/supplier-applications/${id}/site-visits`);
  return visit;
}

export interface ApplicationDocumentSummary {
  id: string;
  fileName: string;
  fileType: string;
  sizeBytes: number;
  docType: string | null;
  uploadedAt: string;
}

/** HEVACRAZ and NOU: the documents stored against an application (KYC files carry a docType). */
export function useApplicationDocumentList(entityType: string, id: string | null) {
  return useSWR<ApplicationDocumentSummary[]>(id ? `/api/admin/application-documents?entityType=${entityType}&entityId=${id}` : null, fetcher);
}

export type AdminCreateSupplierInput = { email: string; region: string };

export async function adminCreateSupplier(body: AdminCreateSupplierInput): Promise<{ inviteUrl: string; emailSent: boolean }> {
  const result = await post<{ inviteUrl: string; emailSent: boolean }>('/api/supplier-applications/admin-create', body);
  await revalidateList('/api/supplier-applications');
  return result;
}

// ---------------------------------------------------------------------------
// Contractors (invitation-only, mirrors supplier invite pattern)
// ---------------------------------------------------------------------------

export function useContractorApplications(enabled = true) {
  return useSWR<ContractorApplication[]>(enabled ? '/api/contractor-applications' : null, fetcher);
}

export type AdminCreateContractorInput = { email: string; region: string };

export async function adminCreateContractor(body: AdminCreateContractorInput): Promise<{ inviteUrl: string; emailSent: boolean }> {
  const result = await post<{ inviteUrl: string; emailSent: boolean }>('/api/contractor-applications/admin-create', body);
  await mutate('/api/contractor-applications');
  return result;
}

export async function submitContractorOnboarding(
  body: Omit<ContractorApplication, 'id' | 'email' | 'region' | 'invitedBy' | 'status' | 'reviewedAt' | 'reviewedBy' | 'reviewNote' | 'submittedAt' | 'createdAt'>,
): Promise<ContractorApplication> {
  const result = await patch<ContractorApplication>('/api/contractor-applications', body);
  await mutate('/api/contractor-applications');
  return result;
}

export async function setSupplierImportQuota(id: string, importQuotaKg: number | null): Promise<void> {
  await patch(`/api/supplier-applications/${id}/quota`, { importQuotaKg });
  await revalidateList('/api/supplier-applications');
}

/** HEVACRAZ step: recommend a supplier to the National Ozone Unit. A reason is required. */
export async function recommendSupplierApplication(id: string, reason: string): Promise<SupplierApplicationRecord> {
  const result = await post<SupplierApplicationRecord>(`/api/supplier-applications/${id}/recommend`, { reason });
  await revalidateList('/api/supplier-applications');
  return result;
}

/** NOU step: final approval of a supplier. A reason is required. */
export async function nouApproveSupplierApplication(id: string, reason: string): Promise<SupplierApplicationRecord> {
  const result = await post<SupplierApplicationRecord>(`/api/supplier-applications/${id}/approve`, { reason });
  await revalidateList('/api/supplier-applications');
  return result;
}

/** NOU step: send a supplier application back to HEVACRAZ with a note. */
export async function returnSupplierApplication(id: string, reason: string): Promise<SupplierApplicationRecord> {
  const result = await post<SupplierApplicationRecord>(`/api/supplier-applications/${id}/return`, { reason });
  await revalidateList('/api/supplier-applications');
  return result;
}

export async function markSupplierApplicationUnderReview(id: string): Promise<SupplierApplicationRecord> {
  const result = await post<SupplierApplicationRecord>(`/api/supplier-applications/${id}/review`);
  await revalidateList('/api/supplier-applications');
  return result;
}

export async function rejectSupplierApplication(id: string, notes?: RejectionNotes): Promise<SupplierApplicationRecord> {
  const result = await post<SupplierApplicationRecord>(`/api/supplier-applications/${id}/reject`, notes ?? {});
  await revalidateList('/api/supplier-applications');
  return result;
}

// ---------------------------------------------------------------------------
// Supplier compliance applications
// ---------------------------------------------------------------------------

export function useSupplierComplianceApplications(enabled = true) {
  return useSWR<SupplierComplianceApplication[]>(enabled ? '/api/supplier-compliance-applications' : null, fetcher);
}

export async function createSupplierComplianceApplication(
  body: Omit<SupplierComplianceApplication, 'id' | 'status' | 'submittedAt' | 'supplierEmail' | 'supplierName'>
): Promise<SupplierComplianceApplication> {
  const result = await post<SupplierComplianceApplication>('/api/supplier-compliance-applications', body);
  await mutate('/api/supplier-compliance-applications');
  return result;
}

export async function approveSupplierComplianceApplication(id: string, reason?: string): Promise<SupplierComplianceApplication> {
  const result = await post<SupplierComplianceApplication>(`/api/supplier-compliance-applications/${id}/approve`, reason ? { reason } : undefined);
  await mutate('/api/supplier-compliance-applications');
  return result;
}

export async function rejectSupplierComplianceApplication(id: string, notes?: string): Promise<SupplierComplianceApplication> {
  const result = await post<SupplierComplianceApplication>(`/api/supplier-compliance-applications/${id}/reject`, { notes });
  await mutate('/api/supplier-compliance-applications');
  return result;
}

// ---------------------------------------------------------------------------
// Supplier ledger
// ---------------------------------------------------------------------------

export function useSupplierLedger(supplierId?: string, enabled = true) {
  const url = supplierId
    ? `/api/supplier-ledger?supplierId=${encodeURIComponent(supplierId)}`
    : '/api/supplier-ledger';
  return useSWR<SupplierLedgerEntry[]>(enabled ? url : null, fetcher);
}

export async function createLedgerEntry(body: Omit<SupplierLedgerEntry, 'id'>): Promise<SupplierLedgerEntry> {
  const result = await post<SupplierLedgerEntry>('/api/supplier-ledger', body);
  await mutate('/api/supplier-ledger');
  return result;
}

export async function markLedgerEntryFiled(id: string): Promise<void> {
  await patch(`/api/supplier-ledger/${id}`, { reportedToNou: true });
  await mutate('/api/supplier-ledger');
}

// ---------------------------------------------------------------------------
// Student applications (public submit + admin review)
// ---------------------------------------------------------------------------

export type StudentApplicationInput = Omit<StudentApplication, 'id' | 'status' | 'submittedAt' | 'reviewedAt' | 'reviewedBy' | 'reviewNote'> & { password: string; province: string };

export interface ApplicationPageQuery {
  /** open (submitted + under review), submitted, under-review, approved, rejected or all. */
  status?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

function useApplicationsPage<T>(path: string, query: ApplicationPageQuery, enabled: boolean) {
  const qs = technicianQueryString({ page: 1, pageSize: 25, ...query });
  return useSWR<Paged<T>>(enabled ? `${path}?${qs}` : null, fetcher, { keepPreviousData: true });
}

export function useStudentApplicationsPage(query: ApplicationPageQuery, enabled = true) {
  return useApplicationsPage<StudentApplication & { emailUnconfirmed?: boolean }>('/api/student-applications', query, enabled);
}

export function useTechnicianApplicationsPage(query: ApplicationPageQuery, enabled = true) {
  return useApplicationsPage<TechnicianApplication & { emailUnconfirmed?: boolean }>('/api/technician-applications', query, enabled);
}

export function useSupplierApplicationsPage(query: ApplicationPageQuery, enabled = true) {
  return useApplicationsPage<SupplierApplicationRecord>('/api/supplier-applications', query, enabled);
}

export function useRegistrationApplicationsPage(query: ApplicationPageQuery, enabled = true) {
  return useApplicationsPage<RegistrationApplication>('/api/registration-applications', query, enabled);
}

export function useStudentApplications() {
  return useSWR<StudentApplication[]>('/api/student-applications', fetcher);
}

/** Sends the student registration as a form: the details as JSON plus the student ID file. */
async function postStudentForm<T>(url: string, body: unknown, idFile: File | null | undefined): Promise<T> {
  const form = new FormData();
  form.set('payload', JSON.stringify(body));
  if (idFile) form.set(STUDENT_ID_FIELD, idFile);
  const res = await fetch(url, { method: 'POST', credentials: 'include', body: form });
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { error?: string };
    throw new ApiError(data.error ?? `Request failed: ${res.status}`, res.status, data as Record<string, unknown>);
  }
  return res.json() as Promise<T>;
}

export async function createStudentApplication(body: StudentApplicationInput, idFile: File): Promise<StudentApplication> {
  const result = await postStudentForm<StudentApplication>('/api/student-applications', body, idFile);
  await revalidateList('/api/student-applications');
  return result;
}

export type AdminCreateStudentInput = Omit<StudentApplication, 'id' | 'status' | 'submittedAt' | 'reviewedAt' | 'reviewedBy' | 'reviewNote'> & { province: string };

export async function adminCreateStudent(body: AdminCreateStudentInput, idFile?: File | null): Promise<{ id: string; status: string }> {
  const result = idFile
    ? await postStudentForm<{ id: string; status: string }>('/api/student-applications/admin-create', body, idFile)
    : await post<{ id: string; status: string }>('/api/student-applications/admin-create', body);
  await revalidateList('/api/student-applications');
  return result;
}

export async function approveStudentApplication(id: string): Promise<StudentApplication> {
  const result = await post<StudentApplication>(`/api/student-applications/${id}/approve`);
  await revalidateList('/api/student-applications');
  return result;
}

/** What an admin sends when rejecting: `applicantMessage` is emailed to the applicant, `internalNotes` is not. */
export interface RejectionNotes {
  applicantMessage?: string;
  internalNotes?: string;
}

export async function rejectStudentApplication(id: string, notes?: RejectionNotes): Promise<StudentApplication> {
  const result = await post<StudentApplication>(`/api/student-applications/${id}/reject`, notes ?? {});
  await revalidateList('/api/student-applications');
  return result;
}

// ---------------------------------------------------------------------------
// Trainer, lecturer and contractor applications (public self-registration + admin review)
// ---------------------------------------------------------------------------

export type RegistrationApplicationInput = {
  role: 'trainer' | 'lecturer' | 'contractor';
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  region: string;
  organisation: string;
  experienceSummary: string;
  details?: Record<string, unknown>;
  idDocumentName?: string;
  /** Hidden honeypot field; always sent empty by the real form. */
  website?: string;
  /** When the form was opened (ms since epoch), so the server can spot instant bot posts. */
  formStartedAt?: number;
};

export interface RecoveryTotals {
  fieldRecoveredKg: number;
  /** Field recovery and approved supplier returns together. */
  emissionsAvoidedTonnes: number;
  /** Gas left out of the tonnes figure because no GWP is known for it. */
  unknownGwp: Array<{ gas: string; kg: number }>;
}

export interface FirstChargeTotals {
  count: number;
  kg: number;
  co2eTonnes: number;
  unknownGwp: Array<{ gas: string; kg: number }>;
  last30Days: { count: number; kg: number };
  byRefrigerant: Array<{ refrigerant: string; kg: number; count: number }>;
  recent: Array<{ id: string; timestamp: string; technicianName: string; clientName: string; location: string; refrigerantType: string; amount: number }>;
}

/** First-time charges of new systems, nationally. Administrators only. */
export function useFirstChargeTotals(enabled = true) {
  return useSWR<FirstChargeTotals>(enabled ? '/api/admin/first-charges' : null, fetcher);
}

/** Refrigerant recovered in the field, all time, counted from technicians' logs. */
export function useRecoveryTotals(enabled = true) {
  return useSWR<RecoveryTotals>(enabled ? '/api/admin/recovery-totals' : null, fetcher);
}

export interface MyStanding {
  technician: {
    registrationNumber: string;
    status: string;
    expiryDate: string;
    certifications: Array<{ name: string; expiryDate: string | null; status: string }>;
  } | null;
  membership: { membershipNumber: string; status: string; expiryDate: string } | null;
  /** For contractors: where their onboarding stands, or null if they have none to complete. */
  contractorOnboarding: string | null;
}

/** A technician's or contractor's own registration, membership and certificate standing. */
export function useMyStanding(enabled = true) {
  return useSWR<MyStanding>(enabled ? '/api/me/standing' : null, fetcher);
}

export interface TrainerCourseStats {
  courses: Array<{
    courseId: string;
    enrolled: number;
    submissions: number;
    pendingGrading: number;
    learnersGraded: number;
    learnersPassed: number;
    passRate: number | null;
  }>;
  readyForCertificate: Array<{ submissionId: string; studentName: string; courseTitle: string; score: number }>;
}

/** Enrolments, pass rates and learners ready for a certificate, for a trainer's courses. */
export function useTrainerCourseStats(enabled = true) {
  return useSWR<TrainerCourseStats>(enabled ? '/api/courses/stats' : null, fetcher);
}

export interface CourseProgressEntry {
  courseId: string;
  completedModules: number[];
  moduleCount: number;
  updatedAt: string;
}

/** The learner's saved progress on every course. */
export function useCourseProgress(enabled = true) {
  return useSWR<CourseProgressEntry[]>(enabled ? '/api/course-progress' : null, fetcher);
}

export async function saveCourseProgress(courseId: string, completedModules: number[]): Promise<void> {
  await put(`/api/courses/${courseId}/progress`, { completedModules });
  await mutate('/api/course-progress');
  // Finishing the last module is what opens the exam.
  await mutate(`/api/courses/${courseId}/exam`);
}

export interface NotificationEntry {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  createdAt: string;
  read: boolean;
}

/** The signed-in user's notifications; refreshes every minute and when the tab regains focus. */
export function useNotifications(enabled = true) {
  return useSWR<{ items: NotificationEntry[]; unread: number }>(enabled ? '/api/notifications' : null, fetcher, {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
  });
}

export async function markNotificationsRead(input: { all: true } | { ids: string[] }): Promise<void> {
  await post('/api/notifications/read', input);
  await mutate('/api/notifications');
}

export interface AdminDashboardSummary {
  technicians: { total: number; active: number };
  regionsWithTechnicians: number;
  reorders: { pendingReviews: number; volumeKgInPeriod: number };
}

/** The admin dashboard's headline figures, counted in the database. */
export function useAdminDashboardSummary(range: string, province: string, enabled = true) {
  const params = new URLSearchParams({ range, province });
  return useSWR<AdminDashboardSummary>(enabled ? `/api/admin/dashboard-summary?${params}` : null, fetcher);
}

/** Compliance Report figures, aggregated in the database. */
export function useComplianceSummary(period: CompliancePeriod) {
  return useSWR<ComplianceSummary>(`/api/admin/compliance-summary?period=${period}`, fetcher, {
    refreshInterval: 120_000,
    keepPreviousData: true,
  });
}

export interface AdminActionItem {
  key: string;
  count: number;
  label: string;
  hint?: string;
  href: string;
}

/** Everything waiting on an administrator. Refreshes every minute. */
export function useAdminActionQueue(enabled = true) {
  return useSWR<{ items: AdminActionItem[]; total: number; email?: { problems: number; href: string } }>(enabled ? '/api/admin/action-queue' : null, fetcher, { refreshInterval: 60_000 });
}

/** Live count of applications waiting for an admin; refreshes every minute. */
export function useApplicationCounts(enabled = true) {
  return useSWR<ApplicationCounts>(enabled ? '/api/admin/application-counts' : null, fetcher, { refreshInterval: 60_000 });
}

export interface NouQueueCounts {
  technicians: number;
  contractors: number;
  suppliers: number;
  total: number;
}

/** Applications HEVACRAZ has recommended that wait for the National Ozone Unit. Refreshes every minute. */
export function useNouQueueCounts(enabled = true) {
  return useSWR<NouQueueCounts>(enabled ? '/api/nou/application-counts' : null, fetcher, { refreshInterval: 60_000 });
}

/** The NOU's queue: applications in pending-nou, per kind. */
export function useNouTechnicianQueue(enabled = true) {
  return useSWR<TechnicianApplication[]>(enabled ? '/api/technician-applications?status=pending-nou' : null, fetcher);
}
export function useNouContractorQueue(enabled = true) {
  return useSWR<RegistrationApplication[]>(enabled ? '/api/registration-applications?status=pending-nou' : null, fetcher);
}
export function useNouSupplierQueue(enabled = true) {
  return useSWR<SupplierApplicationRecord[]>(enabled ? '/api/supplier-applications?status=pending-nou' : null, fetcher);
}

export function useRegistrationApplications() {
  return useSWR<RegistrationApplication[]>('/api/registration-applications', fetcher);
}

export async function createRegistrationApplication(
  body: RegistrationApplicationInput,
): Promise<{ id: string; status: string; role: string }> {
  return post('/api/registration-applications', body);
}

/** Single-step approval by HEVACRAZ: trainers and lecturers only. Contractors go through recommend + NOU approval. */
export async function approveRegistrationApplication(id: string): Promise<RegistrationApplication> {
  const result = await post<RegistrationApplication>(`/api/registration-applications/${id}/approve`);
  await revalidateList('/api/registration-applications');
  return result;
}

/** HEVACRAZ step: recommend a contractor to the National Ozone Unit. A reason is required. */
export async function recommendRegistrationApplication(id: string, reason: string): Promise<RegistrationApplication> {
  const result = await post<RegistrationApplication>(`/api/registration-applications/${id}/recommend`, { reason });
  await revalidateList('/api/registration-applications');
  return result;
}

/** NOU step: final approval of a contractor. A reason is required. */
export async function nouApproveRegistrationApplication(id: string, reason: string): Promise<RegistrationApplication> {
  const result = await post<RegistrationApplication>(`/api/registration-applications/${id}/approve`, { reason });
  await revalidateList('/api/registration-applications');
  return result;
}

/** NOU step: send a contractor application back to HEVACRAZ with a note. */
export async function returnRegistrationApplication(id: string, reason: string): Promise<RegistrationApplication> {
  const result = await post<RegistrationApplication>(`/api/registration-applications/${id}/return`, { reason });
  await revalidateList('/api/registration-applications');
  return result;
}

export async function rejectRegistrationApplication(id: string, notes?: RejectionNotes): Promise<RegistrationApplication> {
  const result = await post<RegistrationApplication>(`/api/registration-applications/${id}/reject`, notes ?? {});
  await revalidateList('/api/registration-applications');
  return result;
}

/** Asks for a fresh confirmation email. The server always answers the same way. */
export async function resendApplicationVerification(email: string): Promise<void> {
  await post('/api/applications/resend-verification', { email });
}

/** Admin: sends an unconfirmed applicant a fresh confirmation link. */
export async function adminResendConfirmation(
  entityType: 'technician_application' | 'student_application' | 'supplier_application' | 'registration_application',
  entityId: string,
): Promise<{ ok: true; email: string }> {
  const result = await post<{ ok: true; email: string }>('/api/admin/applications/resend-confirmation', { entityType, entityId });
  await revalidateList('/api/student-applications');
  await revalidateList('/api/technician-applications');
  await revalidateList('/api/supplier-applications');
  await revalidateList('/api/registration-applications');
  return result;
}

// ---------------------------------------------------------------------------
// Technician applications (public self-registration + admin review)
// ---------------------------------------------------------------------------

export type TechnicianApplicationInput = Omit<
  TechnicianApplication,
  'id' | 'status' | 'submittedAt' | 'reviewedAt' | 'reviewedBy' | 'reviewNote' | 'approvedTechnicianId' | 'registrationNumber'
> & { password: string };

export function useTechnicianApplications() {
  return useSWR<TechnicianApplication[]>('/api/technician-applications', fetcher);
}

export async function createTechnicianApplication(
  body: TechnicianApplicationInput,
): Promise<TechnicianApplication> {
  const result = await post<TechnicianApplication>('/api/technician-applications', body);
  await revalidateList('/api/technician-applications');
  return result;
}

/** HEVACRAZ step: recommend a technician to the National Ozone Unit. A reason is required. */
export async function recommendTechnicianApplication(id: string, reason: string, options?: { linkToExisting?: boolean }): Promise<TechnicianApplication> {
  const result = await post<TechnicianApplication>(`/api/technician-applications/${id}/recommend`, { reason, ...(options?.linkToExisting ? { linkToExisting: true } : {}) });
  await revalidateList('/api/technician-applications');
  return result;
}

/** NOU step: send a technician application back to HEVACRAZ with a note. */
export async function returnTechnicianApplication(id: string, reason: string): Promise<TechnicianApplication> {
  const result = await post<TechnicianApplication>(`/api/technician-applications/${id}/return`, { reason });
  await revalidateList('/api/technician-applications');
  return result;
}

/** NOU step: final approval of a technician. A reason is required. */
export async function nouApproveTechnicianApplication(id: string, reason: string): Promise<TechnicianApplication> {
  const result = await post<TechnicianApplication>(`/api/technician-applications/${id}/approve`, { reason });
  await revalidateList('/api/technician-applications');
  await revalidateList('/api/technicians');
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/memberships'));
  return result;
}

export async function rejectTechnicianApplication(
  id: string,
  payload?: string | { reason?: string; internalNotes?: string; applicantMessage?: string },
): Promise<TechnicianApplication> {
  const body = typeof payload === 'string' ? { notes: payload } : (payload ?? {});
  const result = await post<TechnicianApplication>(`/api/technician-applications/${id}/reject`, body);
  await revalidateList('/api/technician-applications');
  return result;
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
  region: string;
  isDemo: boolean;
  status: string;
}

export function useUsers() {
  return useSWR<AppUser[]>('/api/users', fetcher);
}

// ---------------------------------------------------------------------------
// Gas usage logs (DB-backed)
// ---------------------------------------------------------------------------

/** Fetch aggregated gas usage by job type from the DB */
export function useGasUsage(from?: string, to?: string, enabled = true) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  const key = `/api/jobs/gas-usage${qs ? `?${qs}` : ''}`;
  return useSWR<GasUsageByJobTypeResponse>(enabled ? key : null, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  });
}

/** Save gas usage logs to the DB */
export async function createGasLogs(logs: RefrigerantLog[]): Promise<RefrigerantLog[]> {
  const result = await post<RefrigerantLog[]>('/api/gas-logs', { logs });
  // Every list of gas logs, whatever its date range or limit.
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/gas-logs'));
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/jobs/gas-usage'));
  return result;
}

/** Fetch raw refrigerant logs from the DB (for admin views) */
export function useGasLogs(from?: string, to?: string, limit?: number, enabled = true) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (limit) params.set('limit', String(limit));
  const qs = params.toString();
  return useSWR<RefrigerantLog[]>(enabled ? `/api/gas-logs${qs ? `?${qs}` : ''}` : null, fetcher);
}

// ---------------------------------------------------------------------------
// Job Planner (DB-backed)
// ---------------------------------------------------------------------------

export function usePlannerJobs(enabled = true) {
  return useSWR<PlannerJob[]>(enabled ? '/api/planner-jobs' : null, fetcher);
}

export async function createPlannerJob(
  body: Omit<PlannerJob, 'id' | 'createdAt' | 'updatedAt' | 'technicianId' | 'technicianName'> & {
    technicianId?: string;
    technicianName?: string;
  },
): Promise<PlannerJob> {
  const result = await post<PlannerJob>('/api/planner-jobs', body);
  await mutate('/api/planner-jobs');
  return result;
}

export async function updatePlannerJob(
  id: string,
  body: Partial<Pick<PlannerJob, 'status' | 'notes' | 'checklistItems' | 'amount' | 'refrigerantId' | 'refrigerantType' | 'scheduledDate' | 'location' | 'technicianId'>> & { note?: string },
): Promise<PlannerJob> {
  const result = await patch<PlannerJob>(`/api/planner-jobs/${id}`, body);
  await mutate('/api/planner-jobs');
  // Completing a service job moves its equipment on.
  await mutate('/api/equipment-records');
  // Completing a new system adds its charge to the gas records.
  await mutate((key) => typeof key === 'string' && (key.startsWith('/api/gas-logs') || key.startsWith('/api/jobs/gas-usage') || key === '/api/admin/first-charges'));
  return result;
}

export async function markJobComplete(id: string): Promise<PlannerJob> {
  return updatePlannerJob(id, { status: 'completed' });
}

// ---------------------------------------------------------------------------
// Field Scheduling — equipment register (DB-backed, read-only from the client)
// ---------------------------------------------------------------------------

export async function createEquipmentRecord(body: Record<string, unknown>): Promise<EquipmentRecord> {
  const result = await post<EquipmentRecord>('/api/equipment-records', body);
  await mutate('/api/equipment-records');
  return result;
}

export async function updateEquipmentRecord(id: string, body: Record<string, unknown>): Promise<EquipmentRecord> {
  const result = await patch<EquipmentRecord>(`/api/equipment-records/${id}`, body);
  await mutate('/api/equipment-records');
  return result;
}

export async function archiveEquipmentRecord(id: string): Promise<void> {
  await del(`/api/equipment-records/${id}`);
  await mutate('/api/equipment-records');
}

export function useEquipmentRecords() {
  return useSWR<EquipmentRecord[]>('/api/equipment-records', fetcher);
}

// ---------------------------------------------------------------------------
// Training sessions (DB-backed)
// ---------------------------------------------------------------------------

export function useTrainingSessions(enabled = true) {
  return useSWR<TrainingSession[]>(enabled ? '/api/training-sessions' : null, fetcher);
}

export type TrainingSessionInput = Omit<TrainingSession, 'id' | 'trainerName' | 'trainerEmail' | 'seatsRemaining' | 'status' | 'host'> & {
  /** HEVACRAZ admins only; ignored for trainers. */
  host?: TrainingSession['host'];
};

export async function createTrainingSession(body: TrainingSessionInput): Promise<TrainingSession> {
  const result = await post<TrainingSession>('/api/training-sessions', body);
  await mutate('/api/training-sessions');
  return result;
}

export async function updateTrainingSession(id: string, body: Partial<TrainingSessionInput>): Promise<TrainingSession> {
  const result = await patch<TrainingSession>(`/api/training-sessions/${id}`, body);
  await mutate('/api/training-sessions');
  return result;
}

export async function approveTrainingSession(id: string, reason: string): Promise<TrainingSession> {
  const result = await post<TrainingSession>(`/api/training-sessions/${id}/approve`, { reason });
  await mutate('/api/training-sessions');
  await mutate('/api/admin/action-queue');
  return result;
}

export async function rejectTrainingSession(id: string, reason: string): Promise<TrainingSession> {
  const result = await post<TrainingSession>(`/api/training-sessions/${id}/reject`, { reason });
  await mutate('/api/training-sessions');
  await mutate('/api/admin/action-queue');
  return result;
}

export async function cancelTrainingSession(id: string): Promise<void> {
  await del<{ deleted: true }>(`/api/training-sessions/${id}`);
  await mutate('/api/training-sessions');
}

// ---------------------------------------------------------------------------
// Trainer certificate requests (DB-backed)
// ---------------------------------------------------------------------------

export function useCertificateRequests(enabled = true) {
  return useSWR<TrainerCertificateRequest[]>(enabled ? '/api/certificate-requests' : null, fetcher);
}

export async function createCertificateRequest(
  body: Omit<
    TrainerCertificateRequest,
    'id' | 'trainerName' | 'trainerEmail' | 'overallScore' | 'status' | 'submittedAt'
  >,
): Promise<TrainerCertificateRequest> {
  const result = await post<TrainerCertificateRequest>('/api/certificate-requests', body);
  await mutate('/api/certificate-requests');
  return result;
}

export async function reviewCertificateRequest(
  id: string,
  action: 'approve' | 'reject' | 'issue',
  reason?: string,
): Promise<TrainerCertificateRequest> {
  const result = await post<TrainerCertificateRequest>(`/api/certificate-requests/${id}/${action}`, reason ? { reason } : undefined);
  await mutate('/api/certificate-requests');
  return result;
}

export async function revokeCertificate(id: string, reason: string): Promise<TrainerCertificateRequest> {
  const result = await post<TrainerCertificateRequest>(`/api/certificate-requests/${id}/revoke`, { reason });
  await mutate('/api/certificate-requests');
  return result;
}

// ---------------------------------------------------------------------------
// Approved suppliers directory (DB-backed)
// ---------------------------------------------------------------------------

export function useApprovedSuppliers() {
  return useSWR<ApprovedSupplier[]>('/api/suppliers/approved', fetcher);
}

// ---------------------------------------------------------------------------
// UNEP WhatGas refrigerant registry (DB-backed, synced from services.ozonaction.org)
// ---------------------------------------------------------------------------

export type RefrigerantFilterParams = {
  q?: string;
  page?: number;
  pageSize?: number;
  isHFC?: boolean;
  isHCFC?: boolean;
  isCFC?: boolean;
  isSingle?: boolean;
  isODP?: boolean;
  highGwp?: boolean;
  kigali?: boolean;
  montreal?: boolean;
  safetyClass?: string;
  category?: 'HFO' | 'HC' | 'Natural';
};

function buildRefrigerantQuery(params: RefrigerantFilterParams): string {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  for (const key of ['isHFC', 'isHCFC', 'isCFC', 'isSingle', 'isODP', 'highGwp', 'kigali', 'montreal'] as const) {
    if (params[key] !== undefined) qs.set(key, String(params[key]));
  }
  if (params.safetyClass) qs.set('safetyClass', params.safetyClass);
  if (params.category) qs.set('category', params.category);
  return qs.toString();
}

export function useRefrigerants(params: RefrigerantFilterParams = {}) {
  const qs = buildRefrigerantQuery(params);
  return useSWR<RefrigerantListResponse>(`/api/refrigerants${qs ? `?${qs}` : ''}`, fetcher);
}

// Paged "load more" browsing (e.g. the refrigerant catalogue). Unlike useRefrigerants with a
// growing pageSize, this advances the page number per "load more" click, so it never runs
// into the API's MAX_PAGE_SIZE cap — a fixed page size stays well under it regardless of how
// many pages get loaded. Changing q/filters starts a fresh page series automatically since
// they're part of the SWRInfinite key.
export function useRefrigerantsInfinite(params: Omit<RefrigerantFilterParams, 'page' | 'pageSize'> = {}, pageSize = 24) {
  const getKey = (pageIndex: number, previousPageData: RefrigerantListResponse | null) => {
    if (previousPageData && previousPageData.data.length === 0) return null;
    const qs = buildRefrigerantQuery({ ...params, page: pageIndex + 1, pageSize });
    return `/api/refrigerants?${qs}`;
  };
  return useSWRInfinite<RefrigerantListResponse>(getKey, fetcher);
}

export function useRefrigerant(id: number | null | undefined) {
  return useSWR<Refrigerant>(id != null ? `/api/refrigerants/${id}` : null, fetcher);
}

/** One full WhatGas record by id. */
export async function getRefrigerantById(id: number): Promise<Refrigerant> {
  return fetcher<Refrigerant>(`/api/refrigerants/${id}`);
}

export async function searchRefrigerantsOnce(
  params: RefrigerantFilterParams,
  basePath = '/api/refrigerants',
): Promise<RefrigerantListResponse> {
  const qs = buildRefrigerantQuery(params);
  return fetcher<RefrigerantListResponse>(`${basePath}${qs ? `?${qs}` : ''}`);
}

export function useWhatGasSyncStatus() {
  return useSWR<{ logs: WhatGasSyncLog[]; lastSuccessfulSync: WhatGasSyncLog | null; totalRefrigerants: number }>(
    '/api/admin/sync/whatgas',
    fetcher,
  );
}

export async function triggerWhatGasSync() {
  const result = await post<{ status: string }>('/api/admin/sync/whatgas');
  await mutate('/api/admin/sync/whatgas');
  return result;
}

// ---------------------------------------------------------------------------
// Refrigerant analytics (DB-backed)
// ---------------------------------------------------------------------------

export function useRefrigerantAnalytics() {
  return useSWR<RefrigerantAnalytics>('/api/admin/refrigerant-analytics', fetcher);
}

// ---------------------------------------------------------------------------
// Invites (DB-backed)
// ---------------------------------------------------------------------------

export function useInvites() {
  return useSWR<{ data: Invite[] }>('/api/admin/invites', fetcher);
}

export async function createInvite(body: {
  email: string;
  role: string;
  region: string;
}): Promise<{ invite: Invite; inviteUrl: string; emailSent: boolean }> {
  const result = await post<{ invite: Invite; inviteUrl: string; emailSent: boolean }>('/api/admin/invites', body);
  await mutate('/api/admin/invites');
  return result;
}

export async function revokeInvite(id: string): Promise<Invite> {
  const result = await post<Invite>(`/api/admin/invites/${id}/revoke`);
  await mutate('/api/admin/invites');
  return result;
}

export async function resendInvite(id: string): Promise<{ invite: Invite; inviteUrl: string; emailSent: boolean }> {
  const result = await post<{ invite: Invite; inviteUrl: string; emailSent: boolean }>(`/api/admin/invites/${id}/resend`);
  await mutate('/api/admin/invites');
  return result;
}

export async function resendSupplierInvite(id: string): Promise<{ invite: Invite; inviteUrl: string; emailSent: boolean }> {
  const result = await post<{ invite: Invite; inviteUrl: string; emailSent: boolean }>(`/api/supplier-applications/admin-create/${id}/resend`);
  await mutate('/api/admin/invites');
  return result;
}

// ---------------------------------------------------------------------------
// System users (DB-backed, org_admin only)
// ---------------------------------------------------------------------------

export interface AdminUsersQuery {
  q?: string;
  role?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminUsersResponse {
  data: AdminUserRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export function useAdminUsers({ q, role, page = 1, pageSize = 25 }: AdminUsersQuery = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (q) params.set('q', q);
  if (role) params.set('role', role);
  return useSWR<AdminUsersResponse>(`/api/admin/users?${params}`, fetcher, { keepPreviousData: true });
}

export async function updateAdminUser(
  id: string,
  body: Partial<Pick<AdminUserRecord, 'role' | 'status' | 'region' | 'name'>>,
): Promise<AdminUserRecord> {
  const result = await patch<AdminUserRecord>(`/api/admin/users/${id}`, body);
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/admin/users'));
  return result;
}

export async function bulkUpdateAdminUsers(
  ids: string[],
  status: 'active' | 'suspended',
): Promise<{ updated: number; skipped: number }> {
  const result = await post<{ updated: number; skipped: number }>('/api/admin/users/bulk-status', { ids, status });
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/admin/users'));
  return result;
}

export async function requestAdminPasswordReset(id: string): Promise<void> {
  await post<{ ok: true }>(`/api/admin/users/${id}/password-reset`);
}

// ---------------------------------------------------------------------------
// OCR nameplate scan history (DB-backed)
// ---------------------------------------------------------------------------

export function useOcrScans() {
  return useSWR<{ data: OcrScanRecord[] }>('/api/ocr-scans', fetcher);
}

export async function createOcrScan(body: {
  rawText: string;
  refrigerantCode?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  matchConfidence?: number;
  whatGasRefrigerantId?: number;
}): Promise<OcrScanRecord> {
  const result = await post<OcrScanRecord>('/api/ocr-scans', body);
  await mutate('/api/ocr-scans');
  return result;
}

/** Optional AI second read of the plate text. Resolves with whatever the model could confirm. */
export async function checkNameplateWithAi(rawText: string): Promise<NameplateAiSuggestion> {
  const result = await post<{ suggestion: NameplateAiSuggestion }>('/api/ocr-scans/ai-check', { rawText });
  return result.suggestion;
}

// ---------------------------------------------------------------------------
// Certificate of Conformity requests (DB-backed)
// ---------------------------------------------------------------------------

export function useCocRequests(enabled = true) {
  return useSWR<CocRequest[]>(enabled ? '/api/coc-requests' : null, fetcher);
}

export async function createCocRequest(
  body: Pick<CocRequest, 'clientName' | 'location' | 'equipmentType' | 'installationDate' | 'complianceCheck'> &
    Partial<Pick<CocRequest, 'plannerJobId' | 'installationId' | 'serialNumber' | 'details' | 'checklistSnapshot' | 'evidenceImages' | 'refrigerantCode' | 'refrigerantId' | 'chargeKg'>>,
): Promise<CocRequest> {
  const result = await post<CocRequest>('/api/coc-requests', body);
  await mutate('/api/coc-requests');
  await mutate('/api/installations');
  return result;
}

export async function reviewCocRequest(id: string, action: 'approve' | 'reject', notes?: string): Promise<CocRequest> {
  const result = await post<CocRequest>(`/api/coc-requests/${id}/${action}`, notes ? { notes, reason: notes } : undefined);
  await mutate('/api/coc-requests');
  await mutate('/api/installations');
  return result;
}

// ---------------------------------------------------------------------------
// Installations (DB-backed)
// ---------------------------------------------------------------------------

/** Set on records saved offline: the device's reference and the time the work was saved. */
export interface OfflineRef {
  clientRef?: string;
  recordedAt?: string;
}

export function useFieldImageRecords(limit = 5, enabled = true) {
  return useSWR<ImageRecord[]>(enabled ? `/api/field-images?limit=${limit}` : null, fetcher);
}

export async function createFieldImageRecord(
  body: Omit<ImageRecord, 'id' | 'createdAt'> & OfflineRef,
): Promise<ImageRecord> {
  const result = await post<ImageRecord>('/api/field-images', body);
  await mutate(key => typeof key === 'string' && key.startsWith('/api/field-images'));
  return result;
}

export function useInstallations() {
  return useSWR<Installation[]>('/api/installations', fetcher);
}

export async function createInstallation(
  body: Omit<Installation, 'id' | 'technicianId' | 'technicianName' | 'installationDate' | 'status' | 'cocRequested' | 'cocApproved' | 'cocRequestId' | 'cocApprovalDate'> & OfflineRef,
): Promise<Installation> {
  const result = await post<Installation>('/api/installations', body);
  await mutate('/api/installations');
  return result;
}

export async function updateInstallation(
  id: string,
  body: Partial<Pick<Installation, 'status' | 'cocRequested' | 'cocApproved' | 'cocApprovalDate' | 'checklistSnapshot' | 'sector'>> & { addImages?: string[] },
): Promise<Installation> {
  const result = await patch<Installation>(`/api/installations/${id}`, body);
  await mutate('/api/installations');
  return result;
}

// ---------------------------------------------------------------------------
// Rewards (DB-backed points summary + redemptions)
// ---------------------------------------------------------------------------

export function useRewardSummary(technicianId?: string, enabled = true) {
  const url = technicianId ? `/api/rewards/summary?technicianId=${encodeURIComponent(technicianId)}` : '/api/rewards/summary';
  return useSWR<TechnicianRewardSummary>(enabled ? url : null, fetcher);
}

export function useRewardRedemptions(enabled = true) {
  return useSWR<RewardRedemption[]>(enabled ? '/api/rewards/redemptions' : null, fetcher);
}

export async function createRewardRedemption(rewardId: string): Promise<RewardRedemption> {
  const result = await post<RewardRedemption>('/api/rewards/redemptions', { rewardId });
  await mutate('/api/rewards/redemptions');
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/rewards/summary'));
  return result;
}

export async function reviewRewardRedemption(id: string, action: 'approve' | 'reject', notes?: string): Promise<RewardRedemption> {
  const result = await post<RewardRedemption>(`/api/rewards/redemptions/${id}/${action}`, notes ? { notes, reason: notes } : undefined);
  await mutate('/api/rewards/redemptions');
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/rewards/summary'));
  return result;
}

// ---------------------------------------------------------------------------
// Occupational Accidents (DB-backed)
// ---------------------------------------------------------------------------

export function useOccupationalAccidents() {
  return useSWR<OccupationalAccident[]>('/api/occupational-accidents', fetcher);
}

export async function createOccupationalAccident(
  body: Pick<OccupationalAccident, 'date' | 'jobSite' | 'clientName' | 'severity' | 'description'> &
    Partial<Pick<OccupationalAccident, 'refrigerantInvolved' | 'nearMissFlag' | 'nouNotified'>>,
): Promise<OccupationalAccident> {
  const result = await post<OccupationalAccident>('/api/occupational-accidents', body);
  await mutate('/api/occupational-accidents');
  return result;
}

export async function submitAccidentInvestigation(
  id: string,
  body: Pick<OccupationalAccident, 'rootCause' | 'investigationDate' | 'investigatorName' | 'correctiveActions' | 'preventiveMeasures' | 'status'> & { reason?: string },
): Promise<OccupationalAccident> {
  const result = await post<OccupationalAccident>(`/api/occupational-accidents/${id}/investigate`, body);
  await mutate('/api/occupational-accidents');
  return result;
}

// ---------------------------------------------------------------------------
// Memberships (DB-backed)
// ---------------------------------------------------------------------------

export function useMemberships(params: { province?: string; status?: string; q?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.province) qs.set('province', params.province);
  if (params.status) qs.set('status', params.status);
  if (params.q) qs.set('q', params.q);
  const query = qs.toString();
  return useSWR<Membership[]>(`/api/memberships${query ? `?${query}` : ''}`, fetcher);
}

export async function createMembership(body: { technicianId: string; membershipType?: string; activateTechnician?: boolean }): Promise<Membership> {
  const result = await post<Membership>('/api/memberships', body);
  await mutate((key) => typeof key === 'string' && (key.startsWith('/api/memberships') || (Boolean(body.activateTechnician) && key.startsWith('/api/technicians'))));
  return result;
}

export async function updateMembership(id: string, body: { status?: Membership['status']; renew?: boolean; reason?: string }): Promise<Membership> {
  const result = await patch<Membership>(`/api/memberships/${id}`, body);
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/memberships'));
  return result;
}

// ---------------------------------------------------------------------------
// Audit log / email log (DB-backed, read-only from the client)
// ---------------------------------------------------------------------------

export function useAuditLog(params: { entityType?: string; entityId?: string } = {}) {
  const qs = new URLSearchParams();
  if (params.entityType) qs.set('entityType', params.entityType);
  if (params.entityId) qs.set('entityId', params.entityId);
  const query = qs.toString();
  return useSWR<AuditLogEntry[]>(query ? `/api/audit-log?${query}` : null, fetcher);
}

export interface EmailLogPage {
  items: EmailLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  summary: { days: number; sent: number; delayed: number; delivered: number; failed: number; bounced: number; complained: number };
  types: string[];
}

/** One page of the email activity, filtered in the database. Refreshes every 30 seconds. */
export function useEmailLog(filters: { status?: string; type?: string; q?: string; from?: string; to?: string; page?: number } = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '' && !(key === 'page' && value === 1)) params.set(key, String(value));
  }
  const qs = params.toString();
  return useSWR<EmailLogPage>(`/api/email-log${qs ? `?${qs}` : ''}`, fetcher, { refreshInterval: 30_000, keepPreviousData: true });
}

export async function resendLoggedEmail(id: string): Promise<void> {
  await post(`/api/email-log/${id}/resend`);
  await mutate((key) => typeof key === 'string' && key.startsWith('/api/email-log'));
}

export interface AuditLogPage {
  items: AuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  entityTypes: string[];
}

/** One page of the audit trail, filtered in the database. */
export function useAuditLogPage(filters: { entityType?: string; q?: string; from?: string; to?: string; page?: number } = {}, enabled = true) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '' && !(key === 'page' && value === 1)) params.set(key, String(value));
  }
  const qs = params.toString();
  return useSWR<AuditLogPage>(enabled ? `/api/audit-log${qs ? `?${qs}` : ''}` : null, fetcher, { keepPreviousData: true });
}

/** Report totals counted in the database for one range. Refreshes every 2 minutes. */
export function useReportingSummary(range: ReportRange) {
  return useSWR<ReportingSummary>(`/api/admin/reporting-summary?range=${range}`, fetcher, { refreshInterval: 120_000, keepPreviousData: true });
}
