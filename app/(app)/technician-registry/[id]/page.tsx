'use client';

import { technicianSkillsLabel } from '@/lib/technician-skills';
import { useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, AlertTriangle, Clock, MapPin, Phone, Mail, Briefcase, Award, Calendar, FileText, Building2, Loader2, Camera, User, Download } from 'lucide-react';
import { useTechnician, uploadTechnicianPhoto, useTechnicianCertificationDocuments } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/ui/Toast';
import { NationalCertificatesPanel } from '@/components/technician/NationalCertificatesPanel';
import type { Technician } from '@/types/index';

export default function TechnicianDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { success, info, error: toastError } = useToast();
  const { user: session } = useAuth();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [resendingActivation, setResendingActivation] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const id = typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : undefined;
  const { data: technician, error, isLoading } = useTechnician(id);
  const isReviewer = session?.role === 'trainer' || session?.role === 'lecturer' || session?.role === 'org_admin';

  const handleResendActivation = async () => {
    if (!id) return;
    setResendingActivation(true);
    try {
      const response = await fetch('/api/admin/technicians/activation-invites', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id], resendAll: true }),
      });
      const body = await response.json().catch(() => ({})) as { sent?: number; failed?: Array<{ reason: string }>; error?: string };
      if (!response.ok) throw new Error(body.error ?? 'Could not send the activation email.');
      if (body.sent) success(`Activation email sent to ${technician?.email}.`);
      else toastError(body.failed?.[0]?.reason ?? 'The activation email could not be sent.');
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : 'Could not send the activation email.');
    } finally {
      setResendingActivation(false);
    }
  };

  const handlePhotoSelected = async (file: File) => {
    if (!id) return;
    setUploadingPhoto(true);
    try {
      await uploadTechnicianPhoto(id, file);
      success('Photo uploaded');
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-sm text-[#78716C]">Loading…</div>;
  }

  if (error) {
    return <div className="p-8 text-sm text-red-600">Failed to load. {error.message}</div>;
  }

  if (!technician) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto h-12 w-12 text-[#B45309] mb-4" />
        <h3 className="text-lg font-semibold text-[#1C1917] mb-2">Technician Not Found</h3>
        <p className="text-[#78716C] mb-4">The requested technician could not be found in the registry.</p>
        <button
          onClick={() => router.push('/technician-registry')}
          className="px-4 py-2 bg-[#1C1917] text-white hover:bg-[#44403C] transition-colors"
        >
          Return to Registry
        </button>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-[#EEF3EE] text-[#2F4A2F]',
      inactive: 'bg-[#F5F5F4] text-[#1C1917]',
      suspended: 'bg-red-100 text-red-800',
      pending: 'bg-[#FEF3C7] text-[#92400E]'
    };

    const labels = {
      active: 'Active',
      inactive: 'Inactive',
      suspended: 'Suspended',
      pending: 'Pending'
    };

    const icons = {
      active: CheckCircle,
      inactive: AlertTriangle,
      suspended: AlertTriangle,
      pending: Clock
    };

    const Icon = icons[status as keyof typeof icons];

    return (
      <span className={`flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-full ${styles[status as keyof typeof styles]}`}>
        <Icon className="h-4 w-4" />
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return 'Not set';
    return new Intl.DateTimeFormat('en-ZW', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push('/technician-registry')}
          aria-label="Back to the registry"
          className="p-2 hover:bg-[#F5F5F4] transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-[#57534E]" />
        </button>

        <input
          ref={photoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handlePhotoSelected(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          disabled={uploadingPhoto}
          title="Upload technician photo"
          className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[#E5E0DB] bg-[#FAFAF9] disabled:cursor-wait"
        >
          {technician.photoUrl ? (
            <img src={technician.photoUrl} alt={technician.name} className="h-full w-full object-cover" />
          ) : (
            <User className="mx-auto h-8 w-8 mt-3.5 text-[#A8A29E]" />
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
            {uploadingPhoto ? <Loader2 className="h-5 w-5 animate-spin text-white" /> : <Camera className="h-5 w-5 text-white" />}
          </span>
        </button>

        <div>
          <h1 className="text-2xl font-bold text-[#1C1917]">{technician.name}</h1>
          <p className="text-[#78716C] mt-1">National RAC Technician Verification and Competency Registry</p>
        </div>
        {getStatusBadge(technician.status)}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Personal Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Personal Details */}
          <div className="bg-white border border-[#E5E0DB] shadow-sm p-6">
            <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Personal Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-[#78716C]">Full Name</p>
                <p className="text-[#1C1917]">{technician.name}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#78716C]">National ID</p>
                <p className="text-[#1C1917]">{technician.nationalId}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#78716C]">Registration Number</p>
                <p className="text-[#1C1917]">{technician.registrationNumber}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#78716C]">RAC Sub-sector</p>
                <p className="text-[#1C1917]">{technician.specialization}</p>
                <p className="mt-3 text-sm font-medium text-[#78716C]">Technician Skills</p>
                <p className="text-[#1C1917]">{technicianSkillsLabel(technician.technicianSkills)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#78716C]">Contact Number</p>
                <p className="text-[#1C1917]">{technician.contactNumber}</p>
              </div>
              {technician.email && (
                <div>
                  <p className="text-sm font-medium text-[#78716C]">Email</p>
                  <p className="text-[#1C1917]">{technician.email}</p>
                  {session?.role === 'org_admin' && (
                    <button
                      type="button"
                      onClick={handleResendActivation}
                      disabled={resendingActivation}
                      className="mt-2 min-h-10 border border-[#D6D3D1] bg-white px-3 py-2 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9] disabled:opacity-50"
                    >
                      {resendingActivation ? 'Sending…' : 'Resend Activation Email'}
                    </button>
                  )}
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-[#78716C]">Employment Status</p>
                <p className="text-[#1C1917] capitalize">{technician.employmentStatus.replace('-', ' ')}</p>
              </div>
              {technician.employer && (
                <div>
                  <p className="text-sm font-medium text-[#78716C]">Employer</p>
                  <p className="text-[#1C1917]">{technician.employer}</p>
                </div>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="bg-white border border-[#E5E0DB] shadow-sm p-6">
            <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Location</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-sm font-medium text-[#78716C]">Province</p>
                <p className="text-[#1C1917]">{technician.province}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#78716C]">District</p>
                <p className="text-[#1C1917]">{technician.district}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#78716C]">Region</p>
                <p className="text-[#1C1917]">{technician.region}</p>
              </div>
            </div>
          </div>

          {/* Certifications */}
          <div className="bg-white border border-[#E5E0DB] shadow-sm p-6">
            <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Certifications</h2>
            <div className="space-y-4">
              {technician.certifications.length === 0 ? (
                <p className="text-[#78716C] text-center py-4">No certifications on record</p>
              ) : (
                technician.certifications.map((cert) => (
                  <div key={cert.id} className="border border-[#E5E0DB] p-4 hover:border-[#1C1917] transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-medium text-[#1C1917]">{cert.name}</h3>
                        <p className="text-sm text-[#78716C] mt-1">{cert.issuingBody}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-[#57534E]">
                          <div className="flex items-center gap-1">
                            <FileText className="h-4 w-4" />
                            <span>Cert No: {cert.certificateNumber}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Issued: {formatDate(cert.dateIssued)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Expiry: {formatDate(cert.expiryDate)}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${cert.status === 'valid' ? 'bg-[#EEF3EE] text-[#2F4A2F]' :
                          cert.status === 'expired' ? 'bg-red-100 text-red-800' :
                            'bg-[#FEF3C7] text-[#92400E]'
                        }`}>
                        {cert.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Uploaded certification documents */}
          {isReviewer && <TechnicianDocumentsCard technicianId={technician.id} />}

          {/* Training History */}
          <div className="bg-white border border-[#E5E0DB] shadow-sm p-6">
            <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Training History</h2>
            <div className="space-y-4">
              {technician.trainingHistory.length === 0 ? (
                <p className="text-[#78716C] text-center py-4">No training records on file</p>
              ) : (
                technician.trainingHistory.map((training) => (
                  <div key={training.id} className="border border-[#E5E0DB] p-4 hover:border-[#1C1917] transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-medium text-[#1C1917]">{training.courseName}</h3>
                        <p className="text-sm text-[#78716C] mt-1">{training.provider}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-[#57534E]">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            <span>Completed: {formatDate(training.dateCompleted)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>Duration: {training.duration}</span>
                          </div>
                          {training.certificateNumber && (
                            <div className="flex items-center gap-1">
                              <FileText className="h-4 w-4" />
                              <span>Cert No: {training.certificateNumber}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Registration Details */}
        <div className="space-y-6">
          <div className="bg-white border border-[#E5E0DB] shadow-sm p-6">
            <h2 className="text-lg font-semibold text-[#1C1917] mb-4">Registration Status</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-[#78716C]">Registration Date</p>
                <p className="text-[#1C1917]">{formatDate(technician.registrationDate)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#78716C]">Expiry Date</p>
                <p className="text-[#1C1917]">{formatDate(technician.expiryDate)}</p>
              </div>
              {technician.lastRenewalDate && (
                <div>
                  <p className="text-sm font-medium text-[#78716C]">Last Renewal</p>
                  <p className="text-[#1C1917]">{formatDate(technician.lastRenewalDate)}</p>
                </div>
              )}
              {technician.nextRenewalDate && (
                <div>
                  <p className="text-sm font-medium text-[#78716C]">Next Renewal</p>
                  <p className="text-[#1C1917]">{formatDate(technician.nextRenewalDate)}</p>
                </div>
              )}
            </div>
          </div>


          {isReviewer && (
            <NationalCertificatesPanel
              technicianId={technician.id}
              technicianName={technician.name}
              hasEmail={Boolean(technician.email)}
              canIssue
              canRevoke={session?.role === 'org_admin'}
            />
          )}

          <div className="bg-[#F5F5F4] border border-[#E5E0DB] p-6">
            <h3 className="text-lg font-semibold text-[#44403C] mb-4">Quick Actions</h3>
            <button
              onClick={() => window.print()}
              className="w-full px-4 py-2 bg-white text-[#5A7D5A] border border-[#E5E0DB] hover:bg-[#F5F5F4] transition-colors"
            >
              Print Full Profile
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}

function formatDocumentSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Documents the technician uploaded from their own account, for trainers and administrators reviewing certification. */
function TechnicianDocumentsCard({ technicianId }: { technicianId: string }) {
  const { data, error, isLoading } = useTechnicianCertificationDocuments(technicianId);
  const documents = data?.documents ?? [];

  return (
    <div className="bg-white border border-[#E5E0DB] shadow-sm p-6">
      <h2 className="text-lg font-semibold text-[#1C1917] mb-1">Certification Documents</h2>
      <p className="text-sm text-[#78716C]">Uploaded by the technician from their own account.</p>
      {isLoading ? (
        <p className="mt-4 text-sm text-[#78716C]">Loading…</p>
      ) : error ? (
        <p className="mt-4 text-sm text-red-600">Could not load the uploaded documents.</p>
      ) : documents.length === 0 ? (
        <p className="mt-4 text-sm text-[#78716C]">No documents uploaded yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-[#E5E0DB] rounded-lg border border-[#E5E0DB]">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="flex min-w-0 items-center gap-2 text-sm text-[#1C1917]">
                <FileText className="h-4 w-4 shrink-0 text-[#A8A29E]" aria-hidden="true" />
                <span className="truncate">{doc.fileName}</span>
                <span className="shrink-0 text-xs text-[#78716C]">
                  {formatDocumentSize(doc.sizeBytes)} · {new Date(doc.uploadedAt).toLocaleDateString('en-GB')}
                </span>
              </span>
              <a
                href={`/api/technicians/${technicianId}/certification-documents/${doc.id}`}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#B45309] hover:text-[#B45309]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
