import { ClipboardCheck, Clock3 } from 'lucide-react';
import { KycDocumentList, SiteVisitBlock } from '@/components/supplier/SiteVisitAndKyc';
import { Drawer } from '@/components/ui/Drawer';
import { DetailList, Meta } from '@/components/ui/DetailList';
import { ApplicationStatusPill } from '@/components/supplier/applicationStatus';
import { BTN_PRIMARY, BTN_SECONDARY, formatDate } from '@/components/supplier/styles';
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
  onUnderReview: () => void;
  /** Opens the shared review modal: HEVACRAZ recommends to the NOU, or rejects. */
  onReview: () => void;
}

/** One supplier application in a right-side drawer, with the decision buttons in the sticky footer. */
export default function ApplicationReview({ application, open, onClose, canReview, actingStatus, onUnderReview, onReview }: ApplicationReviewProps) {
  if (!application) return null;
  const name = application.tradingName || application.companyName;
  const decided = application.status === 'approved' || application.status === 'rejected';
  const busy = actingStatus !== null;
  const awaitingNou = application.status === 'pending-nou';
  const survey = application.surveyData
    ? Object.entries(application.surveyData).filter(([, value]) => value !== undefined && value !== null && value !== '')
    : [];

  const footer = canReview && !decided && !awaitingNou ? (
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" disabled={busy || application.status === 'under-review'} onClick={onUnderReview} className={BTN_SECONDARY}>
        <Clock3 className="h-4 w-4" aria-hidden="true" />
        {actingStatus === 'under-review' ? 'Updating…' : 'Mark Under Review'}
      </button>
      <button type="button" disabled={busy} onClick={onReview} className={BTN_PRIMARY}>
        <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
        Review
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
              ...(application.taxNumber ? [{ label: 'TIN Number', value: application.taxNumber, mono: true }] : []),
              ...(application.website ? [{ label: 'Website', value: application.website, mono: true }] : []),
              ...(application.address ? [{ label: 'Address', value: application.address }] : []),
              { label: 'Refrigerants supplied', value: application.refrigerantsSupplied.join(', ') || 'None listed' },
              ...(application.notes ? [{ label: 'Notes', value: application.notes }] : []),
            ]}
          />
        </section>

        <section aria-labelledby="app-kyc">
          <h3 id="app-kyc" className="mb-3 text-sm font-semibold text-[#1C1917]">Company Documents (KYC)</h3>
          <KycDocumentList applicationId={application.id} />
        </section>

        <SiteVisitBlock applicationId={application.id} canRecord={canReview && !decided} />

        {awaitingNou && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Awaiting the National Ozone Unit</p>
            <p className="mt-1">HEVACRAZ has recommended this supplier. Final approval is with the NOU.</p>
          </div>
        )}

        {application.nouReturnNote && application.status === 'under-review' && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Returned by NOU</p>
            <p className="mt-1">{application.nouReturnNote}</p>
          </div>
        )}

        {(application.hevacrazRecommendedBy || application.nouDecidedBy) && (
          <section aria-labelledby="app-twostep">
            <h3 id="app-twostep" className="mb-3 text-sm font-semibold text-[#1C1917]">Approval</h3>
            <DetailList
              items={[
                ...(application.hevacrazRecommendedBy ? [
                  { label: 'Recommended by', value: application.hevacrazRecommendedBy },
                  { label: 'Recommended on', value: application.hevacrazRecommendedAt ? formatDate(application.hevacrazRecommendedAt) : '—', mono: true },
                  { label: 'HEVACRAZ reason', value: application.hevacrazReason || '—' },
                ] : []),
                ...(application.nouDecidedBy ? [
                  { label: application.status === 'approved' ? 'Final approval by' : 'NOU decision by', value: application.nouDecidedBy },
                  { label: 'NOU reason', value: application.nouDecisionReason || '—' },
                ] : []),
              ]}
            />
          </section>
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
