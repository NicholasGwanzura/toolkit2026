'use client';

import { useState } from 'react';
import { Check, Plus, Minus } from 'lucide-react';
import { ButtonLink } from '@/components/marketing/Button';
import { Card, CardBody } from '@/components/marketing/Card';
import { FinalCTA } from '@/components/marketing/FinalCTA';
import { APPLICANT_ROLES } from '@/lib/application-roles';

const PRICING_TIERS = [
  {
    name: 'Student',
    price: 'Free',
    description: 'For Polytechnic students',
    features: [
      'Polytechnic ID verification required',
      'Learning Hub access',
      'Sizing tool and field toolkit',
      'Basic registry listing (student)',
      'Entry-level certifications',
      'Discounted training sessions',
    ],
    cta: 'Apply as a Student',
    highlighted: false,
    badge: 'Students' as string | null,
  },
  {
    name: 'Professional',
    price: 'Free',
    description: 'All portal tools and certifications',
    features: [
      'Full registry listing',
      'All portal tools',
      'COC access',
      'Job logging',
      'Priority support',
      'Training discounts',
    ],
    cta: 'Apply as a Professional',
    highlighted: true,
    badge: null,
  },
];

const PRICING_FAQS = [
  {
    question: 'Who qualifies for the $7/year Student plan?',
    answer: 'Any student currently enrolled at a recognised Polytechnic in Zimbabwe studying HVAC-R, refrigeration, or a related discipline. You will be asked to upload a valid student ID and proof of enrolment during sign-up. Student accounts are verified annually and must be renewed each academic year.',
  },
  {
    question: 'Do I need formal qualifications to join?',
    answer: 'Not for the Student tier. The Professional tier requires either a recognised trade qualification or demonstrated experience verified through our assessment process. Apprentices and self-taught technicians can start with the Student tier (if enrolled) and progress to Professional as they build CPD credits.',
  },
  {
    question: 'What happens if my certification expires?',
    answer: 'You will receive reminder emails 60, 30 and 7 days before expiry. Once expired, your public registry listing is marked "inactive" and you lose access to COC issuance and compliance-gated tools until you renew. Renewal requires continuing professional development (CPD) credits earned through the Learning Hub.',
  },
  {
    question: 'How long does certification approval take?',
    answer: `Review of a technician application usually takes ${APPLICANT_ROLES.technician.reviewTime}, and of a student application ${APPLICANT_ROLES.student.reviewTime}, after you confirm your email. We email you the decision.`,
  },
  {
    question: 'Is my personal data secure?',
    answer: 'Yes. Personal data is encrypted at rest and in transit, and only authorised HEVACRAZ and NOU reviewers can access your registry record. You can request a full data export or deletion at any time.',
  },
];

export default function MembershipPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      {/* Page header */}
      <section className="pt-28 sm:pt-32 pb-14 sm:pb-16 " style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[#B45309] text-xs font-semibold tracking-[0.24em] uppercase mb-3">Membership</p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
            Membership Options
          </h1>
          <p className="mt-5 text-base sm:text-lg text-gray-600 max-w-xl mx-auto leading-relaxed">
            Membership is free for students and professionals.
          </p>
        </div>
      </section>

      {/* Pricing tiers */}
      <section className="pb-16 sm:pb-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch max-w-3xl mx-auto">
            {PRICING_TIERS.map((tier, index) => (
              <Card
                key={index}
                as="article"
                padding="lg"
                tone={tier.highlighted ? 'dark' : 'default'}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3
                    className={`text-lg font-semibold leading-snug ${tier.highlighted ? 'text-white' : 'text-[#1C1917]'}`}
                  >
                    {tier.name}
                  </h3>
                  {tier.badge && (
                    <span className="shrink-0 rounded-md border border-[#E5E0DB] bg-[#FAFAF9] px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#5A7D5A]">
                      {tier.badge}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <p
                    className={`text-4xl font-semibold tracking-tight ${tier.highlighted ? 'text-white' : 'text-[#1C1917]'}`}
                  >
                    {tier.price.split('/')[0]}
                  </p>
                  {tier.price.includes('/') && (
                    <span className={`text-sm ${tier.highlighted ? 'text-white/70' : 'text-gray-500'}`}>
                      /{tier.price.split('/')[1]}
                    </span>
                  )}
                </div>
                <CardBody tone={tier.highlighted ? 'dark' : 'default'}>{tier.description}</CardBody>
                <div className={`mt-6 h-px ${tier.highlighted ? 'bg-white/15' : 'bg-[#E5E0DB]'}`} />
                <ul className="mt-6 space-y-3 flex-1">
                  {tier.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <Check
                        aria-hidden="true"
                        className={`mt-0.5 h-4 w-4 shrink-0 ${tier.highlighted ? 'text-white' : 'text-[#5A7D5A]'}`}
                      />
                      <span className={`text-sm leading-6 ${tier.highlighted ? 'text-white/85' : 'text-gray-600'}`}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
                <ButtonLink
                  href={tier.name === 'Student' ? '/join/student' : '/join'}
                  variant={tier.highlighted ? 'inverse' : 'primary'}
                  fullWidth
                  className="mt-8"
                >
                  {tier.cta}
                </ButtonLink>
              </Card>
            ))}
          </div>
          <p className="mt-10 text-center text-sm text-gray-500">
            Membership is free. You can change track from your dashboard.
          </p>
        </div>
      </section>

      {/* Pricing FAQs */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Membership Questions
            </h2>
          </div>
          <ul className="space-y-4">
            {PRICING_FAQS.map((faq, index) => {
              const open = openFaq === index;
              return (
                <li key={index}>
                  <div
                    className="overflow-hidden rounded-lg border border-[#E5E0DB] bg-white"
                  >
                    <button
                      onClick={() => setOpenFaq(open ? null : index)}
                      className="w-full px-6 py-5 text-left flex justify-between items-center gap-4 transition-colors hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-inset"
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
        </div>
      </section>

      <FinalCTA />
    </div>
  );
}
