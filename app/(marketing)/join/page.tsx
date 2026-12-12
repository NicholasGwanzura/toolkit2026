'use client';

import Image from 'next/image';
import {
  BadgeCheck,
  CheckCircle2,
  Factory,
  GraduationCap,
  HardHat,
  Lock,
  MailCheck,
  Presentation,
  UserRoundCheck,
  Wrench,
} from 'lucide-react';
import { ButtonLink, AnchorButton } from '@/components/marketing/Button';
import { Card, CardBody, CardIcon, CardTitle } from '@/components/marketing/Card';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';
import { APPLICANT_ROLES } from '@/lib/application-roles';

type JoinPath = {
  slug: 'student' | 'technician' | 'trainer' | 'lecturer' | 'contractor' | 'supplier';
  label: string;
  eyebrow: string;
  icon: React.ReactNode;
  title: string;
  audience: string;
  outcome: string;
  timeline: string;
  proof: string;
  features: string[];
  cta: string;
  href: string;
};

const PATHS: JoinPath[] = [
  {
    slug: 'student',
    label: 'Student',
    eyebrow: 'Learning Track',
    icon: <GraduationCap />,
    title: 'Polytechnic Student',
    audience: 'For enrolled HVAC-R, refrigeration, electrical, mechanical and building services students.',
    outcome: 'Learning tools, field references, discounted sessions and an entry-level certification path.',
    timeline: `Reviewed in ${APPLICANT_ROLES.student.reviewTime}`,
    proof: 'Student ID or enrolment proof',
    features: ['Learning Hub access', 'Field toolkit basics', 'Student registry status'],
    cta: 'Apply as a Student',
    href: '/join/student',
  },
  {
    slug: 'technician',
    label: 'Technician',
    eyebrow: 'Registry Track',
    icon: <Wrench />,
    title: 'Working Technician',
    audience: 'For HVAC-R and refrigeration technicians who need a public, QR-verifiable credential.',
    outcome: 'Listing in the national registry, and digital tools for jobs, COCs, permits and refrigerant handling.',
    timeline: `Reviewed in ${APPLICANT_ROLES.technician.reviewTime}`,
    proof: 'National ID, experience, certificates',
    features: ['Public verification listing', 'COC request workflow', 'CPD and renewal tracking'],
    cta: 'Register as a Technician',
    href: '/join/technician',
  },
  {
    slug: 'trainer',
    label: 'Trainer / Assessor',
    eyebrow: 'Training Track',
    icon: <Presentation />,
    title: 'Trainer or Assessor',
    audience: 'For accredited trainers and assessors who deliver and examine HVAC-R training.',
    outcome: 'Create courses, grade learner exams and put technicians forward for certificates.',
    timeline: `Reviewed in ${APPLICANT_ROLES.trainer.reviewTime}`,
    proof: 'Qualifications and assessment experience',
    features: ['Course builder', 'Exam grading', 'Certificate requests'],
    cta: 'Apply as a Trainer',
    href: '/join/trainer',
  },
  {
    slug: 'lecturer',
    label: 'Lecturer',
    eyebrow: 'Training Track',
    icon: <GraduationCap />,
    title: 'College or Polytechnic Lecturer',
    audience: 'For lecturers at colleges and polytechnics teaching refrigeration and air conditioning.',
    outcome: 'Publish approved courses for your students and manage their assessments.',
    timeline: `Reviewed in ${APPLICANT_ROLES.lecturer.reviewTime}`,
    proof: 'Institution and teaching background',
    features: ['Course builder', 'Exam grading', 'Training sessions'],
    cta: 'Apply as a Lecturer',
    href: '/join/lecturer',
  },
  {
    slug: 'contractor',
    label: 'Contractor',
    eyebrow: 'Business Track',
    icon: <HardHat />,
    title: 'Contracting Business',
    audience: 'For installation, ductwork, electrical and general contractors working with HVAC-R equipment.',
    outcome: 'Plan jobs, log refrigerant use, request certificates for completed work and verify the technicians you hire.',
    timeline: `Reviewed in ${APPLICANT_ROLES.contractor.reviewTime}`,
    proof: 'Company, trade and safety details',
    features: ['Job planner and logs', 'Certificate requests', 'Technician verification'],
    cta: 'Register as a Contractor',
    href: '/join/contractor',
  },
  {
    slug: 'supplier',
    label: 'Supplier',
    eyebrow: 'Compliance Track',
    icon: <Factory />,
    title: 'Approved Supplier',
    audience: 'For businesses selling regulated refrigerants into the Zimbabwe market.',
    outcome: 'Verify buyers before sale, submit reorders for review and keep auditable compliance records.',
    timeline: `HEVACRAZ and NOU review, ${APPLICANT_ROLES.supplier.reviewTime}`,
    proof: 'Company, tax, and licence details',
    features: ['Buyer verification', 'Two-stage reorder approval', 'Supplier ledger reporting'],
    cta: 'Register as a Supplier',
    href: '/supplier-register',
  },
];

const STEPS = [
  {
    icon: <UserRoundCheck />,
    title: 'Choose Your Role',
    body: 'Each path asks only for the evidence needed to verify that role.',
  },
  {
    icon: <MailCheck />,
    title: 'Confirm Your Email',
    body: 'We email you a link. Your application is reviewed once you click it.',
  },
  {
    icon: <BadgeCheck />,
    title: 'Get Approved',
    body: 'An administrator reviews your application. We email you the decision, and approved accounts can log in straight away.',
  },
];

export default function JoinPage() {
  return (
    <main className="min-h-screen bg-[#FAFAF9]">
      <section className="relative overflow-hidden bg-[#1C1917] pt-28 text-white sm:pt-32">
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:pb-16">
          <div className="max-w-2xl">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-white/80">Join HEVACRAZ</p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl text-balance">
              HVAC-R Registration in Zimbabwe
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/75">
              Each role has its own verification path. Choose the one that applies to you, confirm your email, and an administrator will review your application and email you the decision.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <AnchorButton href="#join-paths" variant="inverse">
                Compare Join Paths
              </AnchorButton>
              <ButtonLink
                href="/login"
                variant="inverse-outline"
              >
                Already Approved? Sign In
              </ButtonLink>
            </div>
          </div>
          <Image
              src="/images/site/technician-servicing-ac.webp"
              alt="A technician kneeling at a split air-conditioner outdoor unit on a house wall with manifold gauges connected"
              width={1920}
              height={1071}
              sizes="(min-width: 1024px) 560px, 100vw"
              priority
              className="w-full rounded-lg border border-white/15 object-cover aspect-[16/10]"
            />
        </div>
      </section>

      <section id="join-paths" className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PATHS.map((path) => {
              const isOpen = SELF_SIGNUP_OPEN[path.slug];
              return (
              <Card key={path.slug} as="article">
                <div className="flex items-start justify-between gap-4">
                  <CardIcon>{path.icon}</CardIcon>
                  {isOpen ? (
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      {path.eyebrow}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#FAFAF9] border border-[#E5E0DB] px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      <Lock className="h-3 w-3" />
                      Closed
                    </span>
                  )}
                </div>

                <p className="text-xs font-semibold uppercase tracking-wider text-[#5A7D5A]">{path.label}</p>
                <h2 className="mt-1 text-lg font-semibold leading-snug text-[#1C1917]">{path.title}</h2>
                <CardBody>{path.audience}</CardBody>

                <div className="mt-5 border-y border-[#E5E0DB] py-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">What it covers</p>
                  <p className="mt-2 text-sm leading-6 text-gray-600">{path.outcome}</p>
                </div>

                <div className="grid gap-3 pt-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <div className="rounded-md bg-[#FAFAF9] p-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Review</p>
                    <p className="mt-1 text-sm font-semibold text-[#1C1917]">{path.timeline}</p>
                  </div>
                  <div className="rounded-md bg-[#FAFAF9] p-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Proof</p>
                    <p className="mt-1 text-sm font-semibold text-[#1C1917]">{path.proof}</p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5">
                  {path.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm leading-6 text-gray-600">
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#5A7D5A]" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-6">
                  <ButtonLink
                    href={path.href}
                    variant={isOpen ? 'primary' : 'secondary'}
                    fullWidth
                    trailingIcon={isOpen ? undefined : <Lock className="h-4 w-4" aria-hidden="true" />}
                  >
                    {isOpen ? path.cta : 'Registration Closed'}
                  </ButtonLink>
                </div>
              </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pb-20 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 border-y border-[#E5E0DB] py-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#B45309]">What happens next</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#1C1917]">What Happens After You Apply</h2>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {STEPS.map((step) => (
                <Card key={step.title}>
                  <CardIcon>{step.icon}</CardIcon>
                  <CardTitle>{step.title}</CardTitle>
                  <CardBody>{step.body}</CardBody>
                </Card>
              ))}
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-lg bg-[#1C1917] p-6 text-white sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold">Not sure which path applies?</p>
              <p className="mt-1 text-sm text-white/65">Send a message and HEVACRAZ will direct you to the correct application.</p>
            </div>
            <ButtonLink href="/contact" variant="inverse">
              Contact Us
            </ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}
