import React from 'react';
import type { InsulationType } from '@/lib/panel-insulation';

export type AppLanguage = 'en' | 'fr';
export type SafetyAlertColor = 'green' | 'orange' | 'red' | 'blue';
export type RefrigerantRiskLevel = 'low' | 'moderate' | 'high' | 'critical';

export type UserRole = 'technician' | 'trainer' | 'vendor' | 'org_admin' | 'lecturer' | 'student' | 'contractor' | 'nou_officer';

export const UserRole = {
  TECHNICIAN: 'technician' as const,
  TRAINER: 'trainer' as const,
  VENDOR: 'vendor' as const,
  ORG_ADMIN: 'org_admin' as const,
  LECTURER: 'lecturer' as const,
  STUDENT: 'student' as const,
  CONTRACTOR: 'contractor' as const,
  NOU_OFFICER: 'nou_officer' as const,
};

export interface User {
  id: string;
  name: string;
  role: UserRole | string;
  region: string;
  isDemo: boolean;
  avatar?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'failed' | 'pending' | 'offline' | 'error';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  roles: (UserRole | string)[];
  children?: NavItem[];
}

// Processing mode for Sizing Tool (Freezing / Blasting / Holding)
export type ProcessingMode = 'FREEZING' | 'BLASTING' | 'HOLDING';

export const ProcessingModeLabels: Record<ProcessingMode, string> = {
  FREEZING: 'Freezing',
  BLASTING: 'Blast Freezing',
  HOLDING: 'Storage / Holding',
};

export const ProcessingModeDescriptions: Record<ProcessingMode, string> = {
  FREEZING: 'Standard product freezing in a freezer',
  BLASTING: 'High-velocity forced-air freezing for rapid thermal extraction',
  HOLDING: 'Keeping chilled or frozen product at its storage temperature',
};

// Job Types for Sizing Tool
export type JobType = 'C40_FREEZER' | 'C60_FREEZER' | 'C90_FREEZER' | 'COLD_ROOM' | 'FREEZER_ROOM';

export const JobTypeLabels: Record<JobType, string> = {
  C40_FREEZER: 'C40 Freezer',
  C60_FREEZER: 'C60 Freezer',
  C90_FREEZER: 'C90 Freezer',
  COLD_ROOM: 'Cold Room',
  FREEZER_ROOM: 'Freezer Room'
};

export const JobTypeDescriptions: Record<JobType, string> = {
  C40_FREEZER: 'Light commercial freezer up to -20°C',
  C60_FREEZER: 'Medium commercial freezer up to -25°C',
  C90_FREEZER: 'Heavy duty freezer up to -35°C',
  COLD_ROOM: 'Positive temperature cold storage (0°C to +10°C)',
  FREEZER_ROOM: 'Negative temperature storage (-18°C to -25°C)'
};

export const JobTypeDefaults: Record<JobType, { targetTemp: number; defaultLoadingTime: number }> = {
  C40_FREEZER: { targetTemp: -20, defaultLoadingTime: 24 },
  C60_FREEZER: { targetTemp: -25, defaultLoadingTime: 24 },
  C90_FREEZER: { targetTemp: -35, defaultLoadingTime: 24 },
  COLD_ROOM: { targetTemp: 2, defaultLoadingTime: 24 },
  FREEZER_ROOM: { targetTemp: -18, defaultLoadingTime: 24 }
};

// Job interface from old types.ts
export interface Job {
  id: string;
  clientName: string;
  facilityType: 'SUPERMARKET' | 'COLD_STORAGE' | 'RETAIL';
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED';
  lastUpdated: string;
  refrigerantUsage: number;
}

export type PlannerJobStatus = 'scheduled' | 'in-progress' | 'completed' | 'follow-up' | 'cancelled';
export type RefrigerantSafetyClass = 'A1' | 'A2L' | 'A2' | 'A3' | 'B1' | 'B2L' | 'B2' | 'B3';
export type EquipmentStatus = 'normal' | 'due-soon' | 'overdue';
export type SupplierQuotaStatus = 'no-quota' | 'within-quota' | 'near-limit' | 'exceeded';

export interface PlannerServiceRecord {
  id: string;
  date: string;
  notes: string;
  technicianName: string;
  status: PlannerJobStatus;
}

export interface PlannerClient {
  id: string;
  name: string;
  clientName?: string;
  technicianId?: string;
  location: string;
  province: string;
  contactPerson: string;
  contactNumber: string;
  contactDetails?: string;
  equipmentIds?: string[];
  jobHistory?: string[];
  serviceHistory: PlannerServiceRecord[];
}

export interface PlannerSafetyChecklistItem {
  id: string;
  label: string;
  required: boolean;
  completed: boolean;
  appliesTo: RefrigerantSafetyClass[] | 'all';
  completedBy?: string;
  completedAt?: string;
}

export interface PlannerJob {
  id: string;
  clientId: string;
  clientName: string;
  equipmentId?: string;
  /** A newly installed system: the gas and charge must be recorded to complete the job. */
  newSystem?: boolean;
  location: string;
  province: string;
  district?: string;
  technicianId: string;
  technicianName: string;
  jobType: JobType;
  refrigerantClass: RefrigerantSafetyClass;
  refrigerantId?: number;
  refrigerantType?: string;
  amount?: number;
  scheduledDate: string;
  status: PlannerJobStatus;
  preJobChecklistComplete: boolean;
  checklistItems: PlannerSafetyChecklistItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentRecord {
  id: string;
  clientId?: string;
  equipmentId: string;
  clientName: string;
  manufacturer?: string;
  model?: string;
  province: string;
  refrigerantId?: number;
  refrigerantType: string;
  refrigerantClass?: RefrigerantSafetyClass;
  /** Absent when no refrigerant has been recorded. */
  ashraeSafetyClass?: RefrigerantSafetyClass;
  serialNumber?: string;
  chargeKg?: number;
  ratedPowerKw?: number;
  voltageV?: number;
  phase?: 'single' | 'three';
  coolingCapacityKw?: number;
  healthStatus?: 'healthy' | 'watch' | 'critical';
  lastServiceDate: string;
  nextServiceDue: string;
  status: EquipmentStatus;
  technicianId?: string;
  technicianName: string;
  serviceHistory: PlannerServiceRecord[];
  predictedFailureReason?: string;
  recommendedAction?: string;
}

export interface PredictiveAlert {
  id: string;
  equipmentId: string;
  technicianId?: string;
  clientName: string;
  province: string;
  predictedFailureReason: string;
  recommendedAction: string;
  urgency: 'low' | 'medium' | 'high';
  status: EquipmentStatus;
  alertType?: 'service-due' | 'leak-risk' | 'charge-loss' | 'inspection';
  predictedDate?: string;
}

export interface ApprovedSupplier {
  id: string;
  name: string;
  refrigerants: string[];
  approvedRefrigerants?: string[];
  /** Kilograms sold this calendar year. Only returned to administrators and the supplier itself. */
  totalSalesKg?: number;
  /** Annual import quota in kg, or null when none has been set. Same visibility as totalSalesKg. */
  importQuotaKg?: number | null;
  importQuotas?: Record<string, number>;
  usagePercent?: number | null;
  quotaStatus?: SupplierQuotaStatus;
  nouApproved: boolean;
  region: string;
}

export type SupplierRegistrationStatus = ApplicationStatus;

export interface SupplierRegistration extends EmailConfirmationFlag, TwoStepFields {
  id: string;
  companyName: string;
  tradingName?: string;
  registrationNumber: string;
  supplierType: 'importer' | 'wholesaler' | 'distributor' | 'manufacturer' | 'service-partner';
  contactName: string;
  email: string;
  phone: string;
  province: string;
  city: string;
  address: string;
  refrigerantsSupplied: string[];
  taxNumber?: string;
  website?: string;
  notes?: string;
  status: SupplierRegistrationStatus;
  submittedAt: string;
  surveyData?: SupplierSurveyData;
}

// Optional sector-survey answers collected for suppliers — mirrors the technician sector
// survey's self-reported, self-rating structure, adapted to supply/distribution questions.
export interface SupplierSurveyData {
  employeeCountBand?: '1_5' | '6_20' | '21_50' | '51_200' | '200_plus';
  yearsInOperation?: 'under_1' | '1_3' | '4_10' | '11_20' | '20_plus';
  recoveryEquipmentAccess?: 'always' | 'sometimes' | 'rarely' | 'never' | 'no_access';
  storageComplianceConfidence?: number; // 1-5 self-rating
  lowGwpRegulationConfidence?: number; // 1-5 self-rating
  loadSheddingFrequency?: 'never' | 'rarely' | 'occasionally' | 'frequently' | 'daily';
  preferredLanguage?: 'english' | 'shona' | 'ndebele';
  biggestDistributionChallenge?: string;
}

export type ContractorApplicationStatus = 'invited' | 'submitted' | 'under-review' | 'approved' | 'rejected';

// Contractor is invitation-only: an admin creates the invite row (email, region only), the
// invitee sets their own password via /accept-invite, then completes this profile themselves.
export interface ContractorApplication {
  id: string;
  email: string;
  companyName?: string;
  contactName?: string;
  phone?: string;
  region: string;
  tradeSpecialization?: string;
  yearsInOperation?: string;
  teamSize?: string;
  servicesOffered?: string[];
  hasSafetyCertification?: string;
  biggestChallenge?: string;
  invitedBy: string;
  status: ContractorApplicationStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  submittedAt?: string;
  createdAt: string;
}

export type SupplierLedgerDirection = 'purchase' | 'sale';

export interface SupplierLedgerEntry {
  id: string;
  supplierId?: string;
  supplierEmail: string;
  supplierName: string;
  direction: SupplierLedgerDirection;
  technicianId?: string;
  technicianRegistrationNumber?: string;
  counterpartyName: string;
  counterpartyCompany?: string;
  counterpartyType: 'importer' | 'distributor' | 'technician' | 'contractor' | 'retailer' | 'cold-chain-client';
  province: string;
  refrigerant: string;
  quantityKg: number;
  unitPriceUsd: number;
  totalValueUsd: number;
  invoiceNumber: string;
  transactionDate: string;
  referenceMonth: string;
  reportedToNou: boolean;
  clientReported: boolean;
  notes?: string;
}

export type ApplicationStatus = 'submitted' | 'under-review' | 'pending-nou' | 'approved' | 'rejected';

/** Two-step approval details: HEVACRAZ recommends, the National Ozone Unit decides. */
export interface TwoStepFields {
  hevacrazRecommendedBy?: string;
  hevacrazRecommendedAt?: string;
  hevacrazReason?: string;
  nouDecidedBy?: string;
  nouDecidedAt?: string;
  nouDecisionReason?: string;
  nouReturnNote?: string;
  nouReturnedAt?: string;
}

/** True while a self-registered applicant has not yet confirmed their email address. */
export interface EmailConfirmationFlag {
  emailUnconfirmed?: boolean;
  /** Delivery status of the latest confirmation email, only sent for unconfirmed applicants. */
  lastEmail?: { status: string; sentAt: string };
}

export interface RegistrationApplication extends EmailConfirmationFlag, TwoStepFields {
  id: string;
  role: 'trainer' | 'lecturer' | 'contractor';
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  region: string;
  organisation?: string;
  experienceSummary: string;
  details?: Record<string, unknown>;
  idDocumentName?: string;
  status: ApplicationStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  submittedAt: string;
}

export interface StudentApplication extends EmailConfirmationFlag {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  polytech: string;
  fieldOfStudy: string;
  studentIdNumber: string;
  enrolmentYear: number;
  idDocumentName?: string;
  status: ApplicationStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  submittedAt: string;
  surveyData?: StudentSurveyData;
}

// Optional sector-survey answers collected for students — mirrors the technician sector
// survey's self-reported, self-rating structure, adapted to student-facing questions.
export interface StudentSurveyData {
  gender?: 'male' | 'female' | 'prefer_not_to_say';
  ageGroup?: 'under_25' | '25_34' | '35_44' | '45_54' | '55_64' | '65_plus';
  preferredLanguage?: 'english' | 'shona' | 'ndebele';
  practicalEquipmentAccess?: 'full_access' | 'partial_access' | 'no_access';
  confidenceTheory?: number; // 1-5 self-rating
  confidenceHandsOn?: number; // 1-5 self-rating
  internetAccessForCoursework?: 'always' | 'sometimes' | 'rarely' | 'never';
  careerGoal?: 'technician' | 'trainer' | 'supplier' | 'other';
  biggestStudyChallenge?: string;
}

export interface TechnicianApplicationCertification {
  name: string;
  issuingBody: string;
  dateIssued?: string;
  expiryDate?: string;
  certificateNumber?: string;
}

// Optional sector-survey answers, collected alongside the core technician application.
// Mirrors the structure of HEVACRAZ's national technician census (self-reported, all optional).
export interface TechnicianSurveyData {
  gender?: 'male' | 'female' | 'prefer_not_to_say';
  ageGroup?: 'under_25' | '25_34' | '35_44' | '45_54' | '55_64' | '65_plus';
  educationLevel?: 'none' | 'primary' | 'o_level' | 'a_level' | 'vocational' | 'national_certificate' | 'diploma' | 'degree' | 'postgraduate';
  hasCertification?: 'yes' | 'no' | 'studying';
  confidenceTraditionalRefrigerants?: number; // 1-5 self-rating
  confidenceLowGwpRefrigerants?: number; // 1-5 self-rating
  accessToTools?: number; // 1-5 self-rating
  accessToSpareParts?: number; // 1-5 self-rating
  accessToLowGwpRefrigerants?: number; // 1-5 self-rating
  biggestDailyChallenge?: string;
  loadSheddingFrequency?: 'never' | 'rarely' | 'occasionally' | 'frequently' | 'daily';
  refrigerantRecoveryEquipmentUse?: 'always' | 'sometimes' | 'rarely' | 'never' | 'no_access';
  ppeAccess?: 'full_provided' | 'partial_provided' | 'self_provided' | 'none';
  installsEnergyEfficient?: 'always' | 'on_request' | 'sometimes' | 'rarely' | 'never';
  preferredLanguage?: 'english' | 'shona' | 'ndebele';
}

export interface TechnicianApplication extends EmailConfirmationFlag, TwoStepFields {
  id: string;
  name: string;
  nationalId: string;
  registrationNumber: string;
  email: string;
  contactNumber: string;
  province: string;
  district: string;
  region: string;
  specialization: string;
  technicianSkills?: string;
  employmentStatus: 'employed' | 'self-employed' | 'unemployed';
  employer?: string;
  yearsExperience: number;
  certifications: TechnicianApplicationCertification[];
  refrigerantsHandled: string[];
  surveyData?: TechnicianSurveyData;
  status: ApplicationStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
  approvedTechnicianId?: string;
  submittedAt: string;
}

export type SupplierComplianceStatus = 'draft' | 'submitted' | 'under-review' | 'approved' | 'rejected';

export interface SupplierComplianceApplication {
  id: string;
  supplierEmail: string;
  supplierName: string;
  certificateType: 'distribution-compliance' | 'nou-reporting' | 'traceability-audit';
  monthCoverage: string;
  sitesCovered: number;
  contactPerson: string;
  supportingSummary: string;
  status: SupplierComplianceStatus;
  submittedAt: string;
  notes?: string;
}

export interface RefrigerantDefinition {
  code: string;
  name: string;
  ashraeSafetyClass: RefrigerantSafetyClass;
  alertLevel: SafetyAlertColor;
  odp: number;
  gwp: number;
  nouApproved: boolean;
  ppeRequired: string[];
  handlingPrecautions: string[];
}

export interface NOUStats {
  totalTechnicians: number;
  totalPurchasedKg: number;
  totalRecoveredKg: number;
  emissionsAvoidedTonnes: number;
  flaggedDiscrepancies: number;
  greyMarketAlerts: number;
}

export interface NOURefrigerantBreakdown {
  refrigerant: string;
  purchasedKg: number;
  percentage: number;
}

export interface NOUMonthlyTrendPoint {
  month: string;
  purchasedKg: number;
  usedKg: number;
}

export interface NOUDiscrepancyAlert {
  id: string;
  technicianId: string;
  technicianName: string;
  province: string;
  purchasedKg: number;
  loggedUsageKg: number;
  ratio: number;
  flagReason: string;
  action: 'view-profile' | 'investigate' | 'clear-flag';
}

export interface NOUGreyMarketAlert {
  id: string;
  technicianId: string;
  technicianName: string;
  province: string;
  loggedUsageKg: number;
  alertReason: string;
  action: 'view-profile' | 'investigate' | 'clear-flag';
}

// SizingInputs from old types.ts
export interface SizingInputs {
  step: number;
  facilityType: string;
  jobType: JobType;
  processingMode: ProcessingMode;
  roomWidth: number;
  roomLength: number;
  roomHeight: number;
  insulationType: InsulationType;
  wallPanelMm: number;
  ceilingPanelMm: number;
  floorInsulationMm: number;
  // Derived from the panel type and thicknesses above.
  wallUValue: number;
  ceilingUValue: number;
  floorUValue: number;
  ceilingBoundaryTempC: number;
  floorBoundaryTempC: number;
  ambientTemp: number;
  ambientRH: number;
  sitePressureKpa: number;
  productTemp: number;
  productTargetTempC: number;
  /** Other end of the final product temperature range. Unset means a single value; the load uses the midpoint. */
  productTargetTempToC?: number;
  productMass: number;
  productCp: number;
  productCpFrozen: number;
  productFreezingPointC: number;
  productWaterFraction: number;
  loadingTimeHours: number;
  infiltrationAirflowM3h: number;
  internalLoadKw: number;
  defrostHeaterPowerKw: number;
  /** Whether lights, people, equipment and defrost are counted. Left unset, C-series freezers leave them out. */
  includeOtherHeat?: boolean;
  designMarginPct: number;
  // Blasting-specific parameters
  blastAirTemp: number;
  blastAirVelocity: number;
  blastCycleDurationMinutes: number;
  blastPharmaMode: boolean;
  // Holding-specific parameters
  holdTargetTemp: number;
  holdRHPreset: 'general' | 'meat-produce';
  holdRH: number;
  holdDefrostCyclesPerDay: number;
  holdDefrostDurationMin: number;
  holdAirVelocity: number;
  holdRecoveryTimeSec: number;
  holdFloorClearanceCm: number;
  holdAirflowClearanceCm: number;
  // Freezing-specific parameters
  freezeStorageTemp: number;
  freezeRateCHour: number;
  freezeAirVelocity: number;
  freezeProductThicknessMm: number;
  freezeBioStorage: boolean;
}

// Course from old types.ts
export interface Course {
  id: string;
  title: string;
  description: string;
  modules: number;
  progress: number;
  level: 'BASIC' | 'ADVANCED' | 'GWP_SPECIALIST';
  isDownloaded: boolean;
  safetyCategory?: SafetyAlertColor | 'mixed';
  offlineBundleUrl?: string;
  cpd_credits?: number;
}

export interface TrainingSession {
  id: string;
  title: string;
  summary: string;
  venue: string;
  province: string;
  startDate: string;
  endDate: string;
  seats: number;
  seatsRemaining: number;
  trainerName: string;
  trainerEmail: string;
  status: 'scheduled' | 'open' | 'completed' | 'full' | 'pending_approval' | 'rejected' | 'cancelled';
  trainingType: 'course' | 'practical' | 'online' | 'exam' | 'awareness';
  host: 'hevacraz' | 'nou' | 'partner';
  /** Approval trail: only returned to the owning trainer and to HEVACRAZ. */
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  /** True when an approved session was edited and sent back for approval. */
  editedAfterApproval?: boolean;
}

export type TrainerCertificateStatus =
  | 'draft'
  | 'submitted-for-admin-approval'
  | 'admin-approved'
  | 'rejected'
  | 'issued';

export interface TrainerCertificateRequest {
  id: string;
  /** The graded LMS exam this request is based on; absent for a manually entered request. */
  examSubmissionId?: string;
  technicianId: string;
  technicianName: string;
  technicianRegistrationNumber: string;
  technicianCompany: string;
  trainerName: string;
  trainerEmail: string;
  courseTitle: string;
  examDate: string;
  theoryScore: number;
  practicalScore: number;
  overallScore: number;
  notes?: string;
  status: TrainerCertificateStatus;
  submittedAt: string;
  reviewedAt?: string;
  adminReviewer?: string;
  certificateNumber?: string;
  issuedAt?: string;
  /** Fixed when the certificate was issued. */
  expiresAt?: string;
  revokedAt?: string;
  revokedReason?: string;
  revokedBy?: string;
  verificationToken?: string;
  verificationUrl?: string;
  cpdCredits?: number;
}

// RewardItem from old types.ts
export interface RewardItem {
  id: string;
  title: string;
  points: number;
  vendor: string;
}

export type RewardRedemptionStatus = 'requested' | 'fulfilled' | 'rejected';

export interface RewardRedemption {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  rewardId: string;
  rewardTitle: string;
  pointsCost: number;
  status: RewardRedemptionStatus;
  requestedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  notes?: string;
}

export type MembershipStatus = 'active' | 'expired' | 'suspended' | 'revoked';

// Membership is a distinct entity from technician registration — a technician can be
// registered without being an active HEVACRAZ member.
export interface Membership {
  id: string;
  technicianId: string;
  applicationId?: string;
  membershipNumber: string;
  membershipType: string;
  province: string;
  status: MembershipStatus;
  startDate: string;
  expiryDate: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  previousStatus?: string;
  newStatus?: string;
  performedBy: string;
  performedByRole?: string;
  notes?: string;
  createdAt: string;
  /** Name of the record and where to open it, when it still exists (paged list only). */
  recordLabel?: string;
  recordHref?: string;
}

export type EmailLogStatus = 'sent' | 'failed' | 'delivered' | 'bounced' | 'complained' | 'delayed';

export interface EmailLogEntry {
  id: string;
  emailType: string;
  recipientEmail: string;
  subject?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  relatedLabel?: string;
  status: EmailLogStatus;
  errorMessage?: string;
  sentAt: string;
  statusUpdatedAt?: string;
  /** True when this row can be sent again from the log. */
  canResend?: boolean;
}

// Technician Registry Types
export interface Technician {
  id: string;
  name: string;
  nationalId: string;
  registrationNumber: string;
  region: string;
  province: string;
  district: string;
  contactNumber: string;
  email?: string;
  specialization: string;
  technicianSkills?: string;
  certifications: Certification[];
  trainingHistory: TrainingRecord[];
  employmentStatus: 'employed' | 'self-employed' | 'unemployed';
  employer?: string;
  refrigerantsHandled?: string[];
  supplierId?: string;
  registrationDate: string;
  expiryDate: string;
  status: 'active' | 'inactive' | 'suspended' | 'pending';
  lastRenewalDate?: string;
  nextRenewalDate?: string;
  qrToken?: string;
  surveyData?: TechnicianSurveyData;
  /** Short-lived presigned URL, resolved server-side from photoKey on read — never persisted client-side. */
  photoUrl?: string;
}

export interface Certification {
  id: string;
  technicianId?: string;
  type?: string;
  name: string;
  issuingBody: string;
  dateIssued: string;
  issueDate?: string;
  expiryDate: string;
  certificateNumber: string;
  status: 'valid' | 'expired' | 'pending';
  cpd_credits?: number;
}

export interface TrainingRecord {
  id: string;
  courseName: string;
  provider: string;
  dateCompleted: string;
  duration: string;
  certificateNumber?: string;
}

export interface Province {
  id: string;
  name: string;
  districts: string[];
}

export interface RefrigerantLog {
  id: string;
  technicianId: string;
  /** Registry record behind technicianId (a user id). Filled in on read for oversight roles only. */
  registryTechnicianId?: string;
  technicianName: string;
  clientName: string;
  location: string;
  plannerJobId?: string;
  jobType: JobType;
  refrigerantId?: number;
  refrigerantType: string;
  refrigerantClass?: RefrigerantSafetyClass;
  amount: number;
  actionType: 'Charge' | 'Recovery' | 'Leak Repair';
  /** A Charge that is a new system's first-time charge, not a top-up. */
  firstCharge?: boolean;
  timestamp: string;
  approvedSupplierId?: string;
  approvedSupplierName?: string;
  supplierVerified?: boolean;
  odp?: number;
  gwp?: number;
  co2EqEmissions?: number;
  ashraeSafetyClass?: RefrigerantSafetyClass;
  supplierId?: string;
}

export interface InstallationChecklistSnapshot {
  checklistType: 'installation' | 'regassing';
  /** Which wording of the checklist was ticked. */
  version?: string;
  completedItems: number;
  totalItems: number;
  completedAt: string;
  /** The client or job the checklist was filled in for. */
  reference?: string;
  items: Array<{
    id: string;
    text: string;
    category: string;
    /** Done, or marked not applicable (see notApplicable). */
    checked: boolean;
    notApplicable?: boolean;
    source?: string | null;
  }>;
}

// Installation Types
export interface Installation {
  id: string;
  technicianId: string;
  technicianName: string;
  clientName: string;
  location?: string;
  jobDetails: string;
  floorSpace: string;
  jobType: JobType;
  installationDate: string;
  equipmentId?: string;
  /** Domestic, commercial or industrial. Missing on installations recorded before it was asked. */
  sector?: import('@/lib/coc-eligibility').Sector | null;
  ocrScanData?: OcrScanRecord | null;
  nameplateJson?: Record<string, string | number | boolean | null>;
  status: 'pending' | 'approved' | 'rejected';
  /** Evidence photos. The list endpoint leaves this empty and reports `imageCount`; photos load one installation at a time. */
  images: string[];
  imageCount?: number;
  checklistSnapshot?: InstallationChecklistSnapshot | null;
  cocRequested: boolean;
  cocApproved: boolean;
  cocRequestId?: string;
  cocApprovalDate?: string;
}

// Certificate of Conformity
export interface CertificateOfConformity {
  id: string;
  installationId: string;
  certificateNumber: string;
  clientName: string;
  jobType: JobType;
  jobDetails: string;
  floorSpace: string;
  installationDate: string;
  approvedBy: string;
  approvalDate: string;
  technicianName: string;
}
export interface OccupationalAccident {
  id: string;
  technicianId?: string;
  date: string;
  jobSite: string;
  clientName: string;
  severityClass?: 'Critical' | 'High' | 'Medium' | 'Low';
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  description: string;
  technicianName: string;
  refrigerantInvolved?: string;
  nearMissFlag?: boolean;
  nouNotified?: boolean;
  // Investigation fields
  rootCause?: string;
  investigationDate?: string;
  investigatorName?: string;
  correctiveActions?: string;
  preventiveMeasures?: string;
  status?: 'Open' | 'Under Investigation' | 'Closed';
}

export const RootCauseCategories = {
  LACK_OF_TRAINING: {
    label: 'Lack of Training',
    color: '#dc2626',
    description: 'Insufficient or inadequate safety training',
    examples: ['No formal HVAC-R safety certification', 'Missing site-specific induction', 'Inadequate PPE training']
  },
  NEGLIGENCE: {
    label: 'Negligence',
    color: '#ea580c',
    description: 'Failure to follow established safety procedures',
    examples: ['Skipped safety checks', 'PPE not worn', 'Shortcuts taken', 'Rushing to complete job']
  },
  SYSTEM_FAILURE: {
    label: 'System Failure',
    color: '#7c3aed',
    description: 'Equipment, process, or procedural failures',
    examples: ['Equipment malfunction', 'Inadequate safety systems', 'Poor maintenance', 'Design defects']
  },
  ENVIRONMENTAL: {
    label: 'Environmental Factors',
    color: '#0891b2',
    description: 'External conditions beyond control',
    examples: ['Extreme weather', 'Poor lighting', 'Confined space hazards', 'Noise exposure']
  },
  COMMUNICATION: {
    label: 'Communication Failure',
    color: '#ca8a04',
    description: 'Information gaps or miscommunication',
    examples: ['Missing handover', 'Unclear instructions', 'Language barriers', 'No warning signs']
  },
  EQUIPMENT: {
    label: 'Equipment Issue',
    color: '#16a34a',
    description: 'Tool, machinery, or material problems',
    examples: ['Faulty tools', 'Worn-out equipment', 'Wrong equipment used', 'Missing equipment']
  }
};

export const SeverityCategories = {
  Critical: {
    label: 'Critical',
    color: '#dc2626',
    bgColor: '#fef2f2',
    description: 'Fatality, permanent disability, or major environmental damage. Requires immediate regulatory notification.',
    examples: ['Worker fatality', 'Amputation', 'Major refrigerant release', 'Building collapse']
  },
  High: {
    label: 'High',
    color: '#ea580c',
    bgColor: '#fff7ed',
    description: 'Serious injury requiring hospitalization, or significant property/equipment damage.',
    examples: ['Fractures', 'Electrical shock', 'Major refrigerant leak', 'Fire']
  },
  Medium: {
    label: 'Medium',
    color: '#ca8a04',
    bgColor: '#fefce8',
    description: 'Minor injury requiring first aid, or minor property damage. No lost time.',
    examples: ['Cuts/abrasions', 'Minor burns', 'Small refrigerant leak', 'Slip/trip']
  },
  Low: {
    label: 'Low',
    color: '#16a34a',
    bgColor: '#f0fdf4',
    description: 'Near-miss incident or minor issue. No injury or damage.',
    examples: ['Near miss', 'Potential hazard identified', 'Minor oil spill cleaned immediately']
  }
};

export interface WhatGasRefrigerantProfile {
  id: number;
  code: string;
  commonName: string;
  ashraeSafetyClass: string;
  riskColor: SafetyAlertColor;
  riskLevel: RefrigerantRiskLevel;
  typicalUse: string;
  odp: number;
  gwp: number;
  emergencyNotes: string[];
  fieldChecklist: string[];
  whatGasReference: string;
}

export interface OcrScanRecord {
  id: string;
  createdAt: string;
  rawText: string;
  refrigerantCode?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  /** Factory refrigerant charge in kg, when the plate states one. Not saved with the scan; used to prefill the gas register. */
  chargeKg?: number;
  /** Read from the plate when stated; each is left empty rather than guessed. */
  voltageV?: number;
  /** Says which value was taken when the plate gave a voltage range. */
  voltageNote?: string;
  phase?: 'single' | 'three';
  /** Set when the phase was inferred from a 220-240 V supply instead of printed. */
  phaseNote?: string;
  ratedPowerKw?: number;
  /** Plain (nominal) power input, as opposed to the rated one. */
  powerInputKw?: number;
  coolingCapacityKw?: number;
  /** Numbers as printed, for confidence lookup. Not saved. */
  electricalEvidence?: { voltageV?: string; ratedPowerKw?: string; powerInputKw?: string; coolingCapacityKw?: string };
  /** ASHRAE 34 class: 'read' when printed on the plate, 'catalogue' when filled from the matched refrigerant. */
  safetyClass?: string;
  safetyClassSource?: 'read' | 'catalogue';
  safetyClassNote?: string;
  /** Scan-only for now: not part of the equipment record. */
  chargeNote?: string;
  gwp?: number;
  gwpSource?: 'plate' | 'catalogue';
  /** Reference GWP for the refrigerant, set only when the plate figure differs from it by more than 5%. */
  gwpReference?: number;
  gwpNote?: string;
  co2eTonnes?: number;
  /** 'computed' means the plate gave no tCO2e and it was worked out from charge x GWP. */
  co2eSource?: 'read' | 'computed';
  co2eNote?: string;
  efficiency?: Array<{ metric: 'EER' | 'COP' | 'SEER' | 'SCOP' | 'ESEER' | 'IPLV'; value: number; computed?: boolean }>;
  energyClass?: string;
  energyConsumption?: { value: number; unit: 'kWh/year' | 'kWh/24h' };
  ratedCurrentA?: number;
  frequencyHz?: number;
  psLowBar?: number;
  psHighBar?: number;
  ipRating?: string;
  /** YYYY-MM */
  manufactureDate?: string;
  /** Numbers as printed, for confidence lookup. Not saved. */
  extraEvidence?: Record<string, string | undefined>;
  matchConfidence?: number;
  whatGasMatch?: WhatGasRefrigerantProfile | null;
}

export interface Equipment {
  id: string;
  clientId: string;
  manufacturer: string;
  model: string;
  refrigerantType: string;
  refrigerantClass: RefrigerantSafetyClass;
  serialNumber: string;
  healthStatus: 'healthy' | 'watch' | 'critical';
}

export interface SafetySession {
  id: string;
  technicianId: string;
  query: string;
  response: string;
  sourceDocuments: string[];
  refrigerantClass?: string;
  createdAt: string;
  language: AppLanguage;
  emergencyMode: boolean;
}

export interface ImageRecord {
  id: string;
  jobId: string;
  beforeAfter: 'before' | 'after' | 'inspection';
  annotationsJson: Array<{
    id: string;
    x: number;
    y: number;
    label: string;
  }>;
  gpsTag?: string;
  imageDataUrl: string;
  createdAt: string;
}

export interface AnalyticsSnapshot {
  totalHandlers: number;
  totalKgPurchased: number;
  totalKgRecovered: number;
  emissionsAvoided: number;
  leakIncidents: number;
}

export interface ClientProfile {
  id: string;
  technicianId: string;
  clientName: string;
  contactDetails: string;
  location: string;
  equipmentIds: string[];
  jobHistory: string[];
}

export interface JobReport {
  id: string;
  jobId: string;
  technicianId: string;
  pdfUrl: string;
  sentToClient: boolean;
  workPerformed: string;
  refrigerantUsed: string;
  photos: string[];
}

export interface SupplyChainPurchase {
  id: string;
  technicianId: string;
  supplierId: string;
  refrigerantType: string;
  quantityKg: number;
}

export interface RewardAccount {
  id: string;
  technicianId: string;
  totalPoints: number;
  tier: 'starter' | 'pro' | 'elite';
}

export interface MaintenanceAlert {
  id: string;
  equipmentId: string;
  technicianId: string;
  alertType: 'service-due' | 'leak-risk' | 'charge-loss' | 'inspection';
  predictedDate: string;
  status: 'open' | 'scheduled' | 'resolved';
}

export interface EmergencySafetyScript {
  id: string;
  language: AppLanguage;
  title: string;
  refrigerantCode: string;
  severity: SafetyAlertColor;
  steps: string[];
  offlineReady: boolean;
}

export interface CertificateRecord {
  id: string;
  technicianId: string;
  technicianName: string;
  certificateNumber: string;
  certificateType: string;
  issuingBody: string;
  issueDate: string;
  expiryDate: string;
  verificationToken: string;
  verificationUrl: string;
  status: 'valid' | 'expired' | 'revoked' | 'pending' | 'superseded';
  revokedAt?: string;
  revokedReason?: string;
  /** Set for national certificates and ID cards (not for training certificates). */
  kind?: 'certificate' | 'id_card';
  registrationNumber?: string;
  licenceClasses?: string[];
}

export interface GasUsageByJobTypeEntry {
  jobType: JobType;
  label: string;
  totalKg: number;
  chargeKg: number;
  recoveryKg: number;
  leakRepairKg: number;
  count: number;
  refrigerants: string[];
}

export interface GasUsageByJobTypeResponse {
  entries: GasUsageByJobTypeEntry[];
  totalKg: number;
  totalEntries: number;
}

// ---------------------------------------------------------------------------
// UNEP WhatGas refrigerant registry
// ---------------------------------------------------------------------------

export interface Refrigerant {
  id: number;
  odsName: string | null;
  ashraeCode: string | null;
  ashraeTypeId: number | null;
  ashraeTypeName: string | null;
  chemicalType: string | null;
  casCode: string | null;

  formulaList: string[];
  alternativeFormulaList: string[];
  chemicalNameList: string[];
  alternativeChemicalNameList: string[];
  commonTradeNameList: string[];
  realApplications: string[];
  dangerSymbol: unknown[];
  images: unknown[];

  gwp: string | null;
  gwpSource: string | null;
  gwpNote: string | null;
  odp: string | null;
  odpSource: string | null;
  odpNote: string | null;
  mpValue: string | null;
  mpSource: string | null;
  mpNote: string | null;
  kigaliGwpValue: string | null;
  kigaliGwpSource: string | null;

  ashraeSafetyGroup: string | null;
  flammability: string | null;
  toxicity: string | null;

  annexGroupId: number | null;
  annexGroupName: string | null;
  isCtrlMontrealProtocol: boolean | null;

  hsCode: string | null;
  hsCode2017: string | null;
  hsCode2022: string | null;
  unCode: string | null;

  isHFC: boolean;
  isHCFC: boolean;
  isCFC: boolean;
  isODP: boolean;
  isGWP: boolean;
  isSingle: boolean;
  hasIcon: boolean;

  // UNEP OzonAction Gas Card enrichment
  components: { component: string; percent: number | null }[];
  montrealControls: string | null;
  mainUsage: string | null;
  temperatureRange: string | null;
  temperatureGlide: string | null;
  dangers: string | null;
  gascardLogos: string[];
  gascardSyncedAt: string | null;

  detailFetchedAt: string | null;
  lastUpdated: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RefrigerantListResponse {
  data: Refrigerant[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export type WhatGasSyncStatus = 'running' | 'success' | 'partial' | 'failed';
export type WhatGasSyncType = 'manual' | 'daily-incremental' | 'weekly-full';

export interface WhatGasSyncLog {
  id: string;
  syncType: WhatGasSyncType;
  status: WhatGasSyncStatus;
  totalRecords: number;
  createdRecords: number;
  updatedRecords: number;
  failedRecords: number;
  failures: { id: unknown; error: string }[];
  durationMs: number | null;
  triggeredBy: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export type CocRequestStatus = 'submitted' | 'approved' | 'rejected';

export interface CocRequest {
  id: string;
  certificateNumber: string;
  plannerJobId?: string;
  installationId?: string;
  technicianId: string;
  technicianName: string;
  clientName: string;
  location: string;
  equipmentType: string;
  serialNumber?: string;
  sector?: import('@/lib/coc-eligibility').Sector | null;
  refrigerantCode?: string;
  refrigerantId?: number;
  chargeKg?: number;
  installationDate: string;
  details?: string;
  checklistSnapshot?: InstallationChecklistSnapshot | null;
  evidenceImages?: string[];
  complianceCheck: boolean;
  status: CocRequestStatus;
  verificationToken?: string;
  verificationUrl?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  issuedDate?: string;
  submittedAt: string;
  createdAt: string;
}

export interface RefrigerantUsageEntry {
  refrigerant: string;
  totalKg: number;
  count: number;
}

export interface ClassificationBreakdown {
  category: string;
  totalKg: number;
  count: number;
}

export interface RefrigerantAnalytics {
  mostUsed: RefrigerantUsageEntry[];
  mostInstalled: RefrigerantUsageEntry[];
  /** Most recovered gases; `tco2e` is tonnes of CO2e kept out of the atmosphere (kg x GWP / 1000). */
  mostRecovered: Array<RefrigerantUsageEntry & { tco2e: number }>;
  recoverySummary: { totalKg: number; tco2e: number; unknownGwpGases: Array<{ gas: string; kg: number }> };
  classificationBreakdown: ClassificationBreakdown[];
  monthlyTrend: { month: string; totalKg: number; recoveredKg: number; recoveredTco2e: number }[];
  /** Gas logged under names that match no catalogue refrigerant. */
  unlinked: RefrigerantUsageEntry[];
}

// ---------------------------------------------------------------------------
// Invites
// ---------------------------------------------------------------------------

export type InviteStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole | string;
  region: string;
  status: 'active' | 'inactive' | 'suspended' | 'pending';
  isDemo: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Invite {
  id: string;
  email: string;
  role: string;
  region: string;
  token: string | null;
  status: InviteStatus;
  invitedBy: string;
  acceptedAt: string | null;
  expiresAt: string;
  createdAt: string;
}
