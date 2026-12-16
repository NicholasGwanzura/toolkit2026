'use client';

import { ReviewModal, type ReviewModalProps } from '@/components/admin/ReviewModal';
import { useSupplierSiteVisits } from '@/lib/api';
import { KycDocumentList, siteVisitSummary } from '@/components/supplier/SiteVisitAndKyc';
import type { DetailItem } from '@/components/ui/DetailList';

type Props = Omit<ReviewModalProps, 'waitingReason' | 'details'> & {
  applicationId: string;
  /** The waiting reason from the row, used once the visit state is known. */
  waiting: (siteVisitRecorded: boolean | undefined) => string;
  details: DetailItem[];
};

/**
 * The shared review modal for a supplier registration, with the company documents and the site
 * visit added to its details and the visit state folded into the "why it's waiting" line.
 */
export function SupplierReviewModal({ applicationId, waiting, details, ...rest }: Props) {
  const { data: visits } = useSupplierSiteVisits(applicationId);
  const recorded = visits ? visits.length > 0 : undefined;
  const items: DetailItem[] = [
    ...details,
    { label: 'Company Documents (KYC)', value: <KycDocumentList applicationId={applicationId} /> },
    {
      label: 'Site Visit',
      value: recorded === false ? 'Not recorded yet. Close this and use Record Site Visit in the application details.' : siteVisitSummary(visits),
    },
  ];
  return <ReviewModal {...rest} waitingReason={waiting(recorded)} details={items} />;
}

