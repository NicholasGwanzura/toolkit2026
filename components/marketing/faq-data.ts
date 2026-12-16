import { APPLICANT_ROLES } from '@/lib/application-roles';
import { MAX_DOCUMENT_BYTES, MAX_DOCUMENTS_PER_APPLICATION, PROOF_HINTS } from '@/lib/application-documents';

export type FaqCategory = 'general' | 'technicians' | 'contractors' | 'suppliers' | 'students' | 'trainers' | 'lecturers' | 'clients';

export type FaqItem = {
  category: FaqCategory;
  question: string;
  answer: string;
};

export const FAQ_CATEGORIES: { id: FaqCategory; label: string; blurb: string }[] = [
  { id: 'general', label: 'General', blurb: 'Basics that apply to every member.' },
  { id: 'technicians', label: 'Technicians', blurb: 'Certification, CoCs, registry and renewals.' },
  { id: 'contractors', label: 'Contractors', blurb: 'Registration, approval and what comes after.' },
  { id: 'suppliers', label: 'Suppliers', blurb: 'Buyer verification, reorders and compliance.' },
  { id: 'students', label: 'Students', blurb: 'Polytechnic students in HVAC-R programmes.' },
  { id: 'trainers', label: 'Trainers', blurb: 'Trainers and assessors: courses, exams and sessions.' },
  { id: 'lecturers', label: 'Lecturers', blurb: 'Lecturers at recognised institutions.' },
  { id: 'clients', label: 'Clients', blurb: 'Checking a technician or contractor before you hire.' },
];

export const FAQS: FaqItem[] = [
  // General
  {
    category: 'general',
    question: 'How do I become a certified HEVACRAZ member?',
    answer:
      'Register on the platform, submit your qualifications and complete the verification process. Once approved, you receive your certification and access to the member tools. Start at the Join page and choose the track that applies to you.',
  },
  {
    category: 'general',
    question: 'Is my personal data secure?',
    answer:
      'Yes. Personal data is encrypted at rest and in transit, and only authorised HEVACRAZ and NOU reviewers can access your registry record. You can request a full data export or deletion at any time.',
  },

  {
    category: 'general',
    question: 'Who reviews my application?',
    answer:
      'Technician, contractor and supplier applications are reviewed in two steps: HEVACRAZ reviews first, and the NOU (National Ozone Unit) gives final approval. Student, trainer and lecturer applications are reviewed by HEVACRAZ alone. You are emailed the decision.',
  },

  // Students
  {
    category: 'students',
    question: 'Who can register as a student?',
    answer:
      'Any student currently enrolled at a recognised Polytechnic in Zimbabwe studying HVAC-R, refrigeration, or a related discipline. You will be asked to upload a valid student ID and proof of enrolment during sign-up. Student accounts are verified annually and must be renewed each academic year.',
  },
  {
    category: 'students',
    question: 'What can students use on the platform?',
    answer:
      'Learning Hub courses, materials and exams, certification tracking, the Refrigerant Database, the Safety and Incident Reports, and the events calendar. The Commercial Refrigeration Sizing Tool, Field Toolkit and CoCs are for registered technicians and contractors. Once you graduate you can apply for a technician registration.',
  },
  {
    category: 'students',
    question: 'Can I move to a technician registration when I graduate?',
    answer:
      'Yes. When your Polytechnic enrolment ends, you can apply for a technician registration from your dashboard. CPD credits earned as a student carry over and count toward your technician certification assessment. You will be asked to upload graduation evidence.',
  },
  {
    category: 'students',
    question: 'What happens at the end of each academic year?',
    answer:
      'We check continued enrolment 30 days before your student registration anniversary. Upload a fresh student ID or transcript to keep it active. If enrolment has ended, the account becomes read-only until you apply for a technician registration.',
  },
  {
    category: 'students',
    question: 'Can students request or issue Certificates of Conformity (CoCs)?',
    answer:
      'No. Certificates of Conformity are requested and signed only by registered technicians and contractors, who carry legal responsibility for the work. A student registration does not include CoCs.',
  },

  // Technicians
  {
    category: 'technicians',
    question: 'What is a CoC and when do I need one?',
    answer:
      'A Certificate of Conformity (CoC) is a document that verifies a commercial or industrial HVAC-R installation meets Zimbabwean safety and quality standards. It is requested for commercial and industrial installations, modifications, and regulated-refrigerant work. CoCs are not issued for domestic jobs.',
  },
  {
    category: 'technicians',
    question: 'What refrigerants can I legally handle after certification?',
    answer:
      'Certification levels determine the refrigerant classes you are authorised to handle, from lower-GWP A1 synthetics through to flammable hydrocarbons (A3) and ammonia. The Learning Hub and assessments cover each class. The NOU (National Ozone Unit) oversees compliance with the Montreal Protocol and Kigali Amendment requirements.',
  },
  {
    category: 'technicians',
    question: 'How long does certification approval take?',
    answer: `Review of a technician application usually takes ${APPLICANT_ROLES.technician.reviewTime} after you confirm your email. We email you the decision.`,
  },
  {
    category: 'technicians',
    question: 'How does the technician registry help me find clients?',
    answer:
      'The public registry is searchable by potential clients seeking verified HVAC-R professionals. A complete profile with your certifications helps clients find and check you. Businesses verify registry standing before awarding contracts.',
  },
  {
    category: 'technicians',
    question: 'What happens if my certification expires?',
    answer:
      'You receive reminder emails 60, 30, and 7 days before expiry. Once expired, your public registry listing is marked inactive and you lose access to CoC issuance and compliance-gated tools until you renew. Renewal requires CPD credits earned through the Learning Hub.',
  },
  {
    category: 'technicians',
    question: 'Do I need formal qualifications to register as a technician?',
    answer:
      'Technician registration requires either a recognised trade qualification or demonstrated experience verified through our assessment process. Apprentices and self-taught technicians can register as students (if enrolled) or apply directly for assessment, then move to technician registration as they build CPD credits.',
  },
  {
    category: 'technicians',
    question: 'Can I transfer a certification from another country?',
    answer:
      'Yes. Submit your existing credentials through the recognition pathway on your dashboard. The Assessment Committee reviews equivalency against Zimbabwean standards, may request a practical evaluation, and issues a transition certificate if criteria are met. Typical review time: 10 to 14 working days.',
  },

  // Contractors
  {
    category: 'contractors',
    question: 'How long does contractor approval take?',
    answer: `Review of a contractor application usually takes ${APPLICANT_ROLES.contractor.reviewTime}, focusing on ${APPLICANT_ROLES.contractor.reviewFocus}.`,
  },
  {
    category: 'contractors',
    question: 'What can contractors do after approval?',
    answer: `${APPLICANT_ROLES.contractor.afterApproval.join('. ')}.`,
  },

  // Contractors (more)
  {
    category: 'contractors',
    question: 'How is a contractor application reviewed?',
    answer:
      'In two steps. HEVACRAZ reviews your application first and, if it recommends approval, it goes to the NOU (National Ozone Unit) for the final decision. If the NOU needs something looked at again, it returns the application to HEVACRAZ with a note.',
  },
  {
    category: 'contractors',
    question: 'What should a contractor upload?',
    answer: `${PROOF_HINTS.contractor} You can attach up to ${MAX_DOCUMENTS_PER_APPLICATION} files as PDF, JPG or PNG, each ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB or smaller.`,
  },

  // Trainers
  {
    category: 'trainers',
    question: 'What can trainers do after approval?',
    answer: `${APPLICANT_ROLES.trainer.afterApproval.join('. ')}.`,
  },
  {
    category: 'trainers',
    question: 'How is a trainer application reviewed?',
    answer: `HEVACRAZ reviews trainer and assessor applications, checking ${APPLICANT_ROLES.trainer.reviewFocus}. It is a single step and does not go to the NOU. Review usually takes ${APPLICANT_ROLES.trainer.reviewTime}.`,
  },
  {
    category: 'trainers',
    question: 'What should a trainer upload?',
    answer: `${PROOF_HINTS.trainer} You can attach up to ${MAX_DOCUMENTS_PER_APPLICATION} files as PDF, JPG or PNG, each ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB or smaller.`,
  },
  {
    category: 'trainers',
    question: 'How do I get a training session on the calendar?',
    answer:
      'Plan the session with its details, schedule and venue, then submit it. HEVACRAZ reviews the plan, and it appears on the public calendar only once approved. You are notified of the decision. Changing the title, dates, venue or seats of an approved session sends it back to HEVACRAZ for approval.',
  },

  // Lecturers
  {
    category: 'lecturers',
    question: 'What can lecturers do after approval?',
    answer: `${APPLICANT_ROLES.lecturer.afterApproval.join('. ')}.`,
  },
  {
    category: 'lecturers',
    question: 'How is a lecturer application reviewed?',
    answer: `HEVACRAZ reviews lecturer applications, checking ${APPLICANT_ROLES.lecturer.reviewFocus}. It is a single step and does not go to the NOU. Review usually takes ${APPLICANT_ROLES.lecturer.reviewTime}.`,
  },
  {
    category: 'lecturers',
    question: 'What should a lecturer upload?',
    answer: `${PROOF_HINTS.lecturer} You can attach up to ${MAX_DOCUMENTS_PER_APPLICATION} files as PDF, JPG or PNG, each ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB or smaller.`,
  },

  // Clients
  {
    category: 'clients',
    question: 'How can I check that a technician is certified?',
    answer:
      'Use the Find a Certified Technician page. It checks a technician against the national registry, so you can confirm their standing before you hire them.',
  },
  {
    category: 'clients',
    question: 'Do I need an account to check a technician?',
    answer:
      'No. Find a Certified Technician is a public page. Registered contractors can also verify technician certificates from inside the platform before they hire.',
  },
  {
    category: 'clients',
    question: 'What does a Certificate of Conformity tell me?',
    answer:
      'A Certificate of Conformity (CoC) verifies that a commercial or industrial HVAC-R installation meets Zimbabwean safety and quality standards. CoCs are not issued for domestic jobs. It is requested and signed only by registered technicians and contractors, who carry legal responsibility for the work.',
  },

  // Suppliers
  {
    category: 'suppliers',
    question: 'How do suppliers join HEVACRAZ?',
    answer:
      `Apply online using Register as Supplier on the Join page, with your company, contact and refrigerant details. Confirm your email, then HEVACRAZ and the NOU review the application, which usually takes ${APPLICANT_ROLES.supplier.reviewTime}. Once approved, the account can use the Verify Buyer tool and the Reorder queue.`,
  },
  {
    category: 'suppliers',
    question: 'Can suppliers sell gas to anyone who walks in?',
    answer:
      'No. Registered suppliers must use the Verify Buyer tool before any regulated-refrigerant transaction. It confirms the buyer is a HEVACRAZ-certified technician in good standing. Sales to unregistered buyers are flagged to the NOU automatically and can result in supplier sanctions.',
  },
  {
    category: 'suppliers',
    question: 'How does the two-step reorder approval work?',
    answer:
      'When you submit a refrigerant reorder request, HEVACRAZ reviews first for quota and compliance alignment. If approved, the request moves to the NOU for final sign-off on the gas type and volume. You receive status updates at each step, and the full trail is timestamped for audit purposes.',
  },
  {
    category: 'suppliers',
    question: 'What if I sell to an unregistered buyer by mistake?',
    answer:
      'If the Verify Buyer tool returned "not found" or "revoked" and the sale proceeded anyway, the incident is logged and a compliance officer will contact you within 48 hours. First-time good-faith errors usually result in a training requirement; repeated or wilful sales trigger NOU sanctions and possible de-listing from the supplier directory.',
  },
  {
    category: 'suppliers',
    question: 'What documentation is required to keep supplier status?',
    answer:
      'An annual NOU trading licence renewal, up-to-date insurance, proof of proper refrigerant storage and disposal practices, and clean standing in the reorder audit log. We review supplier credentials every 12 months; lapsed documentation pauses your ability to transact until resolved.',
  },
];
