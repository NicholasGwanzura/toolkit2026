'use client';

import Image from 'next/image';
import {
  Globe,
  UserCheck,
  ShieldCheck,
  Users,
  FileCheck,
  Scale,
  BookOpen,
  Briefcase,
  ExternalLink,
  CheckCircle,
} from 'lucide-react';
import { Card, CardBody, CardGrid, CardHeader, CardMeta, CardTitle } from '@/components/marketing/Card';

const HERO_TAGS = [
  'NOU Operated',
  'UNEP Aligned',
  'Montreal Protocol',
  'Kigali Amendment',
  'SI 49 of 2023',
];

const PURPOSE = [
  {
    icon: <Users />,
    title: 'One Place to Register',
    body:
      'Technicians, contractors, refrigerant suppliers and students apply online from any device. Each applicant uploads their qualifications or company documents once, and their membership number and digital certificate follow from the same record.',
  },
  {
    icon: <ShieldCheck />,
    title: 'Reviewed by Industry, Approved by the NOU',
    body:
      'HEVACRAZ reviews every application first, including a site visit for suppliers. The National Ozone Unit then gives final approval, and the applicant is emailed the outcome with the reason for any decision.',
  },
  {
    icon: <UserCheck />,
    title: 'Anyone Can Check a Registration',
    body:
      'Clients, employers and suppliers can confirm a registration by name, membership number or a QR code scan. The result shows live status, so a lapsed or suspended registration is never passed off as current.',
  },
];

type OperatorFact = { label: string; value: string } | { label: string; list: string[] };

const OPERATORS: { short: string; kind: string; name: string; step: string; logo: string; facts: OperatorFact[] }[] = [
  {
    short: 'HEVACRAZ',
    kind: 'Industry Body',
    name: 'HEVACRAZ',
    step: 'Step 1 · Review',
    logo: '/logos/hevacraz-logo.jpeg',
    facts: [
      { label: 'Full Name', value: 'HVAC-R Association of Zimbabwe' },
      {
        label: 'Represents',
        value: 'Refrigeration and air-conditioning technicians, engineers and training centres across Zimbabwe.',
      },
      {
        label: 'Role on the Hub',
        list: [
          'Reviews every application and recommends it to the NOU',
          'Carries out site visits for supplier applications',
          'Keeps the technician registry and professional standards',
          'Delivers training and certification',
        ],
      },
    ],
  },
  {
    short: 'NOU',
    kind: 'Regulatory Authority',
    name: 'National Ozone Unit (NOU)',
    step: 'Step 2 · Final Approval',
    logo: '/logos/nou-seal.png',
    facts: [
      { label: 'Part Of', value: 'Ministry of Environment, Climate and Wildlife' },
      {
        label: 'Role on the Hub',
        list: [
          'Gives final approval on every registration',
          'Oversees the refrigerant supply chain and import quotas',
          'Enforces against grey market refrigerant',
          'Reports national consumption to UNEP',
        ],
      },
      { label: 'Supported By', value: 'UNEP and its OzonAction programme, and the Multilateral Fund for the Implementation of the Montreal Protocol' },
    ],
  },
];

const LEGAL_FRAMEWORK = [
  {
    icon: <Scale />,
    kind: 'National Law',
    title: 'Statutory Instrument 49 of 2023',
    body:
      'Zimbabwe’s implementation of the Kigali Amendment. Establishes quotas and phase-down schedules for HFCs, prohibits specific high-GWP refrigerants, and sets penalties for non-compliance. The platform tracks every import, purchase, usage and recovery event under SI 49.',
  },
  {
    icon: <FileCheck />,
    kind: 'International Treaty',
    title: 'The Kigali Amendment (2016)',
    href: 'https://ozone.unep.org/treaties/montreal-protocol/amendments/kigali-amendment-2016-amendment-montreal-protocol-agreed',
    body:
      'International agreement to phase down hydrofluorocarbons (HFCs). Zimbabwe ratified the Kigali Amendment and is obligated to reduce HFC consumption by 85% by 2047. The platform’s supply chain tracking supports this obligation.',
  },
  {
    icon: <Globe />,
    kind: 'International Treaty',
    title: 'Montreal Protocol on Substances that Deplete the Ozone Layer',
    href: 'https://ozone.unep.org/treaties/montreal-protocol',
    body:
      'The founding international environmental treaty governing ozone-depleting substances. Zimbabwe has been a party since 1992. Annual reporting to the Ozone Secretariat is a legal obligation, and the platform automates it.',
  },
  {
    icon: <BookOpen />,
    kind: 'Support Programme',
    title: 'UNEP OzonAction Programme',
    href: 'https://www.unep.org/ozonaction',
    body:
      'The United Nations Environment Programme’s capacity-building initiative supporting developing countries to meet Montreal Protocol obligations. The platform follows OzonAction’s guidance on digital tools for national ozone units.',
  },
];

const PARTNERS = [
  {
    logo: '/logos/nou-seal.png',
    name: 'National Ozone Unit Zimbabwe',
    role: 'Operating authority',
  },
  {
    logo: '/logos/hevacraz-logo.jpeg',
    name: 'HEVACRAZ',
    role: 'Industry partner',
  },
  {
    logo: '/logos/unep-emblem.png',
    name: 'UNEP OzonAction',
    role: 'International partner',
  },
  {
    icon: <Briefcase />,
    name: 'Multilateral Fund for the Implementation of the Montreal Protocol',
    role: 'Funding mechanism',
  },
  {
    logo: '/logos/ministry-of-environment.jpeg',
    name: 'Ministry of Environment, Climate and Wildlife',
    role: 'Government oversight',
  },
];

export default function AboutPage() {

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      {/* Section 1: Hero */}
      <section
        className="pt-28 sm:pt-32 pb-16 sm:pb-20"
        style={{ backgroundColor: '#1C1917' }}
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-[#D97706] text-xs font-semibold mb-4">
            About the platform
          </p>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight text-white max-w-4xl">
            Zimbabwe’s Platform for Refrigerant Compliance
          </h1>

          <p className="mt-6 max-w-2xl text-base sm:text-lg text-white/70 leading-relaxed">
            Operated by the National Ozone Unit with industry support from HEVACRAZ. Aligned with
            the Kigali Amendment and Montreal Protocol obligations.
          </p>

          {/* Partner logo placeholders */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl">
            <div
              className="flex items-center gap-4 border border-white/15 bg-white/5 p-6"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center bg-white">
                <Image src="/logos/nou-seal.png" alt="" width={44} height={44} className="h-11 w-11 object-contain" />
              </span>
              <div>
                <p className="text-xs text-white/60">Operating authority</p>
                <p className="text-sm font-semibold text-white mt-0.5">National Ozone Unit Zimbabwe</p>
              </div>
            </div>
            <div
              className="flex items-center gap-4 border border-white/15 bg-white/5 p-6"
            >
              <Image
                src="/logos/hevacraz-logo.jpeg"
                alt="HEVACRAZ"
                width={48}
                height={48}
                className="shrink-0 w-12 h-12 rounded-full object-cover border"
                style={{ borderColor: 'rgba(255,255,255,0.25)' }}
              />
              <div>
                <p className="text-xs text-white/60">Industry partner</p>
                <p className="text-sm font-semibold text-white mt-0.5">HEVACRAZ</p>
              </div>
            </div>
          </div>

          {/* Tag row */}
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[11px] sm:text-xs font-medium text-white/70">
            {HERO_TAGS.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-[#D97706] shrink-0" />
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Team photo */}
      <section className="pt-16 sm:pt-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Image
            src="/images/site/about-team-rooftop.webp"
            alt="Four technicians, men and women, standing beside a condensing unit on a Harare rooftop with jacaranda trees and the city skyline behind"
            width={1920}
            height={1071}
            sizes="(min-width: 1280px) 1216px, 100vw"
            className="w-full border border-[#E5E0DB] object-cover aspect-[16/10] md:aspect-[21/9]"
          />
        </div>
      </section>

      {/* Section 2: Our purpose */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Registration Hub
            </h2>
          </div>

          <CardGrid cols={1} className="md:grid-cols-3">
            {PURPOSE.map((item, i) => (
              <Card key={item.title} cell>
                <CardHeader icon={item.icon} index={i + 1} />
                <CardTitle>{item.title}</CardTitle>
                <CardBody>{item.body}</CardBody>
              </Card>
            ))}
          </CardGrid>
        </div>
      </section>

      {/* Section 3: Institutional structure */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Who Operates the Registration Hub
            </h2>
            <p className="mt-4 text-gray-600 leading-relaxed text-base">
              The National Ozone Unit, a regulatory authority, and HEVACRAZ, an industry body, run the platform together.
            </p>
          </div>

          <CardGrid cols={1} className="lg:grid-cols-2">
            {OPERATORS.map((org) => (
              <article key={org.short} className="flex flex-col bg-white">
                <header className="flex items-center gap-4 border-b border-[#E5E0DB] bg-[#FAFAF9] p-6 sm:p-7">
                  <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center border border-[#E5E0DB] bg-white">
                    <Image src={org.logo} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-contain" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] uppercase tracking-wide text-[#78716C]">{org.kind}</p>
                    <h3 className="mt-0.5 text-lg font-semibold leading-snug text-[#1C1917]">{org.name}</h3>
                  </div>
                  <span className="hidden shrink-0 border border-[#D97706]/40 bg-[#FFFBEB] px-2 py-1 font-mono text-[11px] font-semibold text-[#B45309] sm:inline-block">
                    {org.step}
                  </span>
                </header>

                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="mb-4 inline-block self-start border border-[#D97706]/40 bg-[#FFFBEB] px-2 py-1 font-mono text-[11px] font-semibold text-[#B45309] sm:hidden">
                    {org.step}
                  </p>
                  <dl className="divide-y divide-[#F5F5F4] text-sm">
                    {org.facts.map((fact) => (
                      <div key={fact.label} className="grid grid-cols-1 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_1fr] sm:gap-4">
                        <dt className="font-mono text-[11px] uppercase tracking-wide text-[#78716C] sm:pt-0.5">{fact.label}</dt>
                        <dd className="leading-6 text-[#44403C]">
                          {'list' in fact ? (
                            <ul className="space-y-1.5">
                              {fact.list.map((duty) => (
                                <li key={duty} className="flex gap-2.5">
                                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-[#5A7D5A]" aria-hidden="true" />
                                  {duty}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            fact.value
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </article>
            ))}
          </CardGrid>
        </div>
      </section>

      {/* Section 5: Legal and regulatory framework */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Legal and Regulatory Framework
            </h2>
          </div>

          <CardGrid as="ul" cols={1} className="md:grid-cols-2">
            {LEGAL_FRAMEWORK.map((item) => (
              <Card as="li" key={item.title} cell>
                <CardHeader icon={item.icon} index={item.kind} />
                <CardTitle>{item.title}</CardTitle>
                <CardBody>{item.body}</CardBody>
                {'href' in item && item.href ? (
                  <CardMeta arrow>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#B45309] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[#D97706]"
                    >
                      {new URL(item.href).hostname.replace(/^www\./, '')}
                    </a>
                  </CardMeta>
                ) : null}
              </Card>
            ))}
          </CardGrid>

          <div className="mt-10 flex flex-col items-center gap-2 text-center text-sm">
            <p className="font-mono text-[11px] uppercase tracking-wide text-[#78716C]">External References</p>
            {[
              { href: 'https://ozone.unep.org/treaties/montreal-protocol', label: 'Montreal Protocol' },
              { href: 'https://www.unep.org/ozonaction', label: 'UNEP OzonAction' },
            ].map((ref) => (
              <a
                key={ref.href}
                href={ref.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#B45309] underline-offset-4 hover:underline"
              >
                {ref.label}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Partners and acknowledgements */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Partners and Acknowledgements
            </h2>
          </div>

          <CardGrid cols={3}>
            {PARTNERS.map((p, i) => (
              <Card key={p.name} cell>
                <CardHeader
                  icon={
                    p.logo ? (
                      <Image src={p.logo} alt="" width={32} height={32} className="h-7 w-7 object-contain" />
                    ) : (
                      p.icon
                    )
                  }
                  index={i + 1}
                />
                <CardTitle as="p">{p.name}</CardTitle>
                <CardMeta>{p.role}</CardMeta>
              </Card>
            ))}
          </CardGrid>

          <p className="mt-10 text-center text-sm text-gray-500 max-w-2xl mx-auto leading-relaxed">
            The platform supports Zimbabwe’s commitments under the Montreal Protocol and the Kigali
            Amendment.
          </p>
        </div>
      </section>
    </div>
  );
}
