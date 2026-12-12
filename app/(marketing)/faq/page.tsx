'use client';

import { useState } from 'react';
import { GraduationCap, Wrench, Factory, HelpCircle, Plus, Minus } from 'lucide-react';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { APPLICANT_ROLES } from '@/lib/application-roles';

type Category = 'general' | 'students' | 'technicians' | 'suppliers';

type FAQ = {
  category: Category;
  question: string;
  answer: string;
};

const FAQS: FAQ[] = [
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

  // Students
  {
    category: 'students',
    question: 'Who qualifies for the $7/year Student plan?',
    answer:
      'Any student currently enrolled at a recognised Polytechnic in Zimbabwe studying HVAC-R, refrigeration, or a related discipline. You will be asked to upload a valid student ID and proof of enrolment during sign-up. Student accounts are verified annually and must be renewed each academic year.',
  },
  {
    category: 'students',
    question: 'What is included in the Student plan?',
    answer:
      'Learning Hub access, the sizing tool, the field toolkit, a basic student registry listing, an entry-level certification path, and discounted pricing on public training sessions. You can upgrade to Professional at any time once you graduate.',
  },
  {
    category: 'students',
    question: 'Can I upgrade from Student to Professional when I graduate?',
    answer:
      'Yes. When your Polytechnic enrolment ends, you can upgrade in-dashboard. CPD credits earned during your student year carry over and count toward your Professional certification assessment. You will be prompted to upload graduation evidence.',
  },
  {
    category: 'students',
    question: 'What happens at the end of each academic year?',
    answer:
      'We verify continued enrolment 30 days before your Student plan anniversary. Upload a fresh student ID or transcript to extend the $7/year pricing. If enrolment has ended, the account converts to a read-only state until you either upgrade to Professional or apply for a different tier.',
  },
  {
    category: 'students',
    question: 'Do I get access to the Certificate of Conformity (COC) tool?',
    answer:
      'Not under the Student plan. COC issuance requires Professional-tier certification so the signing technician carries full legal responsibility. Students can shadow COC work, submit practice entries, and review completed COCs through the Learning Hub.',
  },

  // Technicians
  {
    category: 'technicians',
    question: 'What is a COC and when do I need one?',
    answer:
      'A Certificate of Conformity (COC) is a mandatory document that verifies your HVAC-R installation meets Zimbabwean safety and quality standards. It is required for all new installations, modifications, and certain maintenance work involving regulated refrigerants.',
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
      'You receive reminder emails 60, 30, and 7 days before expiry. Once expired, your public registry listing is marked inactive and you lose access to COC issuance and compliance-gated tools until you renew. Renewal requires CPD credits earned through the Learning Hub.',
  },
  {
    category: 'technicians',
    question: 'Do I need formal qualifications to join as a Professional?',
    answer:
      'The Professional tier requires either a recognised trade qualification OR demonstrated experience verified through our assessment process. Apprentices and self-taught technicians can start with the Student tier (if enrolled) or apply directly for assessment, then progress to Professional as they build CPD credits.',
  },
  {
    category: 'technicians',
    question: 'Can I transfer a certification from another country?',
    answer:
      'Yes. Submit your existing credentials through the recognition pathway on your dashboard. The Assessment Committee reviews equivalency against Zimbabwean standards, may request a practical evaluation, and issues a transition certificate if criteria are met. Typical review time: 10 to 14 working days.',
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

const CATEGORIES: { id: Category | 'all'; label: string; icon?: React.ReactNode; accent?: string }[] = [
  { id: 'all', label: 'All Questions', icon: <HelpCircle className="h-3.5 w-3.5" /> },
  { id: 'students', label: 'Students', icon: <GraduationCap className="h-3.5 w-3.5" />, accent: '#5A7D5A' },
  { id: 'technicians', label: 'Technicians', icon: <Wrench className="h-3.5 w-3.5" />, accent: '#B45309' },
  { id: 'suppliers', label: 'Suppliers', icon: <Factory className="h-3.5 w-3.5" />, accent: '#1C1917' },
];

const SECTION_META: Record<
  Category,
  { label: string; accent: string; icon: React.ReactNode; blurb: string }
> = {
  general: {
    label: 'General',
    accent: '#6B7280',
    icon: <HelpCircle className="h-4 w-4" />,
    blurb: 'Basics that apply to every member.',
  },
  students: {
    label: 'For Students',
    accent: '#5A7D5A',
    icon: <GraduationCap className="h-4 w-4" />,
    blurb: 'Polytechnic students on the $7/year track.',
  },
  technicians: {
    label: 'For Technicians',
    accent: '#B45309',
    icon: <Wrench className="h-4 w-4" />,
    blurb: 'Certification, COCs, registry, and renewals.',
  },
  suppliers: {
    label: 'For Suppliers',
    accent: '#1C1917',
    icon: <Factory className="h-4 w-4" />,
    blurb: 'Buyer verification, reorders, and compliance.',
  },
};

const SECTION_ORDER: Category[] = ['general', 'students', 'technicians', 'suppliers'];

export default function FaqPage() {
  const [filter, setFilter] = useState<Category | 'all'>('all');
  const [openKey, setOpenKey] = useState<string | null>(null);

  const visibleCategories = SECTION_ORDER.filter((c) => (filter === 'all' ? true : filter === c));

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      {/* Hero */}
      <section className="pt-28 sm:pt-32 pb-14 sm:pb-16 " style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[#B45309] text-xs font-semibold tracking-[0.24em] uppercase mb-3">Support</p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
            Frequently Asked Questions
          </h1>
          <p className="mt-5 text-base sm:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Answers grouped for students, technicians and suppliers.
          </p>
        </div>
      </section>

      {/* Category chips */}
      <div className="sticky top-[72px] sm:top-[80px] z-30 bg-white border-b" style={{ borderColor: '#E5E0DB' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 overflow-x-auto py-3 scrollbar-none">
            {CATEGORIES.map((c) => {
              const active = filter === c.id;
              const accent = c.accent ?? '#1C1917';
              return (
                <button
                  key={c.id}
                  onClick={() => setFilter(c.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 ${
                    active ? 'text-white' : 'text-[#1C1917]/80 hover:text-[#1C1917] hover:bg-[#FAFAF9]'
                  }`}
                  style={{
                    backgroundColor: active ? accent : 'white',
                    borderColor: active ? accent : '#E5E0DB',
                  }}
                  aria-pressed={active}
                >
                  {c.icon}
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* FAQ sections */}
      <section className="py-12 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-14">
          {visibleCategories.map((cat) => {
            const meta = SECTION_META[cat];
            const items = FAQS.filter((f) => f.category === cat);
            if (items.length === 0) return null;
            return (
              <section key={cat} id={cat} aria-labelledby={`heading-${cat}`}>
                <header className="mb-6 flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#5A7D5A]/10 text-[#5A7D5A]"
                  >
                    {meta.icon}
                  </span>
                  <div>
                    <h2
                      id={`heading-${cat}`}
                      className="text-xl font-semibold"
                      style={{ color: '#1C1917' }}
                    >
                      {meta.label}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">{meta.blurb}</p>
                  </div>
                </header>

                <ul className="space-y-4">
                  {items.map((faq, idx) => {
                    const key = `${cat}-${idx}`;
                    const open = openKey === key;
                    return (
                      <li key={key}>
                        <div
                          className={`overflow-hidden rounded-lg border bg-white ${open ? 'border-[#1C1917]/30' : 'border-[#E5E0DB]'}`}
                        >
                          <button
                            onClick={() => setOpenKey(open ? null : key)}
                            className="w-full px-6 py-5 text-left flex justify-between items-center gap-4 transition-colors hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309]"
                            aria-expanded={open}
                          >
                            <span className="font-semibold text-base" style={{ color: '#1C1917' }}>
                              {faq.question}
                            </span>
                            <span
                              aria-hidden="true"
                              className="shrink-0 flex items-center justify-center w-8 h-8 text-[#1C1917]"
                            >
                              {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                            </span>
                          </button>
                          <div
                            className={`grid transition-[grid-template-rows] duration-200 ${
                              open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="px-6 pb-5 text-sm leading-6 text-gray-600">
                                {faq.answer}
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          {visibleCategories.length === 0 && (
            <p className="text-center text-gray-500 py-12">No questions in this category yet.</p>
          )}

          <p className="text-center text-sm text-gray-500 pt-4">
            Still have questions?{' '}
            <a href="/contact" className="font-semibold underline underline-offset-4" style={{ color: '#B45309' }}>
              Contact Us
            </a>
            .
          </p>
        </div>
      </section>

      <FinalCTA />
    </div>
  );
}
