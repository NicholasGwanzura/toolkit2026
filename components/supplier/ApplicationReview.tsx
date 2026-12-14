import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList, Meta } from '@/components/ui/DetailList';
import { ApplicationStatusPill } from '@/components/supplier/applicationStatus';
import { BTN_DANGER, BTN_PRIMARY, BTN_SECONDARY, HINT, INPUT, LABEL, formatDate } from '@/components/supplier/styles';
import type { SupplierApplicationRecord } from '@/lib/api';
import type { SupplierRegistrationStatus, SupplierSurveyData } from '@/types/index';

const SURVEY_LABELS: Record<keyof SupplierSurveyData, string> = {
  employeeCountBand: 'Employee count',
  yearsInOperation: 'Years in operation',
  recoveryEquipmentAccess: 'Recovery equipment access',
  storageComplianceConfidence: 'Storage compliance confidence',
  lowGwpRegulationConfidence: 'Low-GWP regulation confidence',
  loadSheddingFrequency: 'Load-shedding frequency',
  preferredLanguage: 'Preferred language',
  biggestDistributionChallenge: 'Biggest distribution challenge',
};

const SURVEY_VALUE_LABELS: Record<string, string> = {
  '1_5': '1–5',
  '6_20': '6–20',
  '21_50': '21–50',
  '51_200': '51–200',
  '200_plus': '200+',
  under_1: 'Under 1 year',
  '1_3': '1–3 years',
  '4_10': '4–10 years',
  '11_20': '11–20 years',
  '20_plus': '20+ years',
  no_access: 'No access',
};

function formatSurveyValue(value: unknown) {
  if (typeof value === 'number') return `${value}/5`;
  if (typeof value === 'string') return SURVEY_VALUE_LABELS[value] ?? value.replace(/_/g, ' ');
  return String(value);
}

export interface ApplicationReviewProps {
  application: SupplierApplicationRecord | null;
  open: boolean;
  onClose: () => void;
  canReview: boolean;
  actingStatus: SupplierRegistrationStatus | null;
  reviewNote: string;
  onReviewNote: (value: string) => void;
  onUnderReview: () => void;
  onApprove: () => void;
  onReject: () => void;
}

/** One supplier application in a right-side drawer, with the decision buttons in the sticky footer. */
export default function ApplicationReview({ application, open, onClose, canReview, actingStatus, reviewNote, onReviewNote, onUnderReview, onApprove, onReject }: ApplicationReviewProps) {
  if (!application) return null;
  const name = application.tradingName || application.companyName;
  const decided = application.status === 'approved' || application.status === 'rejected';
  const busy = actingStatus !== null;
  const survey = application.surveyData
    ? Object.entries(application.surveyData).filter(([, value]) => value !== undefined && value !== null && value !== '')
    : [];

  const footer = canReview ? (
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" disabled={busy || decided} onClick={onUnderReview} className={BTN_SECONDARY}>
        <Clock3 className="h-4 w-4" aria-hidden="true" />
        {actingStatus === 'under-review' ? 'Updating…' : 'Mark Under Review'}
      </button>
      <button type="button" disabled={busy || decided} onClick={onReject} className={BTN_DANGER}>
        <XCircle className="h-4 w-4" aria-hidden="true" />
        {actingStatus === 'rejected' ? 'Rejecting…' : 'Reject'}
      </button>
      <button type="button" disabled={busy || application.status === 'approved'} onClick={onApprove} className={BTN_PRIMARY}>
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        {actingStatus === 'approved' ? 'Approving…' : 'Approve'}
      </button>
    </div>
  ) : undefined;

  return (
    <Drawer open={open} onClose={onClose} title={name} description={<ApplicationStatusPill status={application.status} />} footer={footer}>
      <div className="space-y-6">
        <section aria-labelledby="app-contact">
          <h3 id="app-contact" className="mb-3 text-sm font-semibold text-[#1C1917]">Contact</h3>
          <DetailList
            items={[
              { label: 'Contact person', value: application.contactName },
              { label: 'Email', value: application.email, mono: true },
              { label: 'Phone', value: application.phone, mono: true },
              { label: 'Submitted', value: formatDate(application.submittedAt), mono: true },
            ]}
          />
        </section>

        <section aria-labelledby="app-company">
          <h3 id="app-company" className="mb-3 text-sm font-semibold text-[#1C1917]">Company</h3>
          <DetailList
            items={[
              { label: 'Registration number', value: application.registrationNumber, mono: true },
              { label: 'Supplier type', value: <span className="capitalize">{application.supplierType.replace('-', ' ')}</span> },
              { label: 'Location', value: `${application.city}, ${application.province}` },
              ...(application.taxNumber ? [{ label: 'Tax number', value: application.taxNumber, mono: true }] : []),
              ...(application.website ? [{ label: 'Website', value: application.website, mono: true }] : []),
              ...(application.address ? [{ label: 'Address', value: application.address }] : []),
              { label: 'Refrigerants supplied', value: application.refrigerantsSupplied.join(', ') || 'None listed' },
              ...(application.notes ? [{ label: 'Notes', value: application.notes }] : []),
            ]}
          />
        </section>

        {!decided && canReview && (
          <div>
            <label htmlFor="supplier-review-note" className={LABEL}>Review note</label>
            <textarea
              id="supplier-review-note"
              value={reviewNote}
              onChange={(event) => onReviewNote(event.target.value)}
              aria-describedby="supplier-review-note-hint"
              rows={3}
              placeholder="Missing documents, questionnaire concerns or compliance corrections"
              className={`${INPUT} mt-1`}
            />
            <p id="supplier-review-note-hint" className={HINT}>Required when rejecting. The note is saved and included in the rejection email.</p>
          </div>
        )}

        {application.reviewNote && (
          <div className="rounded-lg border border-[#E5E0DB] bg-[#FAFAF9] p-4 text-sm text-[#44403C]">
            <p className="font-semibold text-[#1C1917]">Review note</p>
            <p className="mt-1">{application.reviewNote}</p>
            {application.reviewedAt && <p className="mt-2 text-xs text-[#57534E]">Updated <Meta>{formatDate(application.reviewedAt)}</Meta></p>}
          </div>
        )}

        <section aria-labelledby="app-survey">
          <h3 id="app-survey" className="mb-3 text-sm font-semibold text-[#1C1917]">Questionnaire and Compliance Answers</h3>
          {survey.length > 0 ? (
            <DetailList items={survey.map(([key, value]) => ({ label: SURVEY_LABELS[key as keyof SupplierSurveyData] ?? key, value: formatSurveyValue(value) }))} />
          ) : (
            <p className="text-sm text-[#57534E]">No questionnaire answers were saved for this application.</p>
          )}
        </section>
      </div>
    </Drawer>
  );
}
