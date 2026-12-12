'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Globe,
  UserCheck,
  ShieldCheck,
  Users,
  GitBranch,
  Award,
  Wrench,
  FileCheck,
  Scale,
  BookOpen,
  Landmark,
  Briefcase,
  Mail,
  Plus,
  Minus,
  ExternalLink,
  CheckCircle,
} from 'lucide-react';
import { ButtonLink } from '@/components/marketing/Button';
import { Card, CardBody, CardEyebrow, CardIcon, CardTitle } from '@/components/marketing/Card';
import { PlatformOverview } from '@/components/marketing/PlatformOverview';
import { FinalCTA } from '@/components/marketing/FinalCTA';

const HERO_TAGS = [
  'NOU Operated',
  'UNEP Aligned',
  'Montreal Protocol',
  'Kigali Amendment',
  'SI 49 of 2023',
];

const PURPOSE = [
  {
    icon: <Globe />,
    title: 'Protect the Ozone Layer',
    body:
      'Zimbabwe committed to the Montreal Protocol in 1992 and the Kigali Amendment in 2017. The platform gives the National Ozone Unit a record of every kilogram of controlled refrigerant in the country, from approved supplier through certified technician to field use and recovery.',
  },
  {
    icon: <UserCheck />,
    title: 'Raise Professional Standards',
    body:
      'HEVACRAZ, the HVAC-R Association of Zimbabwe, has long worked to raise the standard of refrigeration and air-conditioning work across the country. The platform gives every HEVACRAZ-affiliated technician digital tools, certifications and continuing professional development.',
  },
  {
    icon: <ShieldCheck />,
    title: 'Support National Compliance',
    body:
      'Statutory Instrument 49 of 2023 implements Zimbabwe’s HFC and HCFC phase-down obligations. The platform automates compliance reporting, certification issuance, refrigerant tracking and UNEP submissions, which reduces manual administration and supports enforcement.',
  },
];

const PLATFORM_CAPABILITIES = [
  {
    icon: <Users />,
    title: 'National Technician Registry',
    body: 'Every certified refrigerant handler in Zimbabwe, listed, verified and searchable by the public, businesses and NOU regulators.',
    eyebrow: 'Identity',
  },
  {
    icon: <GitBranch />,
    title: 'Refrigerant Supply Chain Tracking',
    body: 'End-to-end chain of custody from approved supplier to field deployment.',
    eyebrow: 'Chain of Custody',
  },
  {
    icon: <Award />,
    title: 'Digital Certification and COC Issuance',
    body: 'QR-verified certificates with tamper-proof authentication.',
    eyebrow: 'Output',
  },
  {
    icon: <Wrench />,
    title: 'Field and Safety Tools',
    body: 'AI guidance based on ASHRAE and UNEP documents, with offline access for remote sites.',
    eyebrow: 'In the Field',
  },
  {
    icon: <FileCheck />,
    title: 'UNEP and Montreal Protocol Reporting',
    body: 'Automated annual compliance reports formatted for submission to the Ozone Secretariat and the Multilateral Fund.',
    eyebrow: 'Reporting',
  },
];

const LEGAL_FRAMEWORK = [
  {
    icon: <Scale />,
    title: 'Statutory Instrument 49 of 2023',
    body:
      'Zimbabwe’s implementation of the Kigali Amendment. Establishes quotas and phase-down schedules for HFCs, prohibits specific high-GWP refrigerants, and sets penalties for non-compliance. The platform tracks every import, purchase, usage and recovery event under SI 49.',
  },
  {
    icon: <FileCheck />,
    title: 'The Kigali Amendment (2016)',
    body:
      'International agreement to phase down hydrofluorocarbons (HFCs). Zimbabwe ratified the Kigali Amendment and is obligated to reduce HFC consumption by 85% by 2047. The platform’s supply chain tracking supports this obligation.',
  },
  {
    icon: <Globe />,
    title: 'Montreal Protocol on Substances that Deplete the Ozone Layer',
    body:
      'The founding international environmental treaty governing ozone-depleting substances. Zimbabwe has been a party since 1992. Annual reporting to the Ozone Secretariat is a legal obligation, and the platform automates it.',
  },
  {
    icon: <BookOpen />,
    title: 'UNEP OzonAction Programme',
    body:
      'The United Nations Environment Programme’s capacity-building initiative supporting developing countries to meet Montreal Protocol obligations. The platform follows OzonAction’s guidance on digital tools for national ozone units.',
  },
];

const PARTNERS = [
  {
    icon: <Landmark />,
    name: 'National Ozone Unit Zimbabwe',
    role: 'Operating authority',
  },
  {
    logo: '/logos/hevacraz-logo.jpeg',
    name: 'HEVACRAZ',
    role: 'Industry partner',
  },
  {
    icon: <Globe />,
    name: 'UNEP',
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

const CONTACTS = [
  {
    label: 'National Ozone Unit',
    purpose: 'Institutional and regulatory queries',
    email: 'nou@environment.gov.zw',
    address: 'Ministry of Environment, Climate and Wildlife, 12th Floor, Kaguvi Building, Central Avenue, Private Bag 7753 Causeway, Harare, Zimbabwe',
    phone: '(263) 4 701551/701691/2, +263 778 410 281',
  },
  {
    label: 'HEVACRAZ',
    purpose: 'Technician registration and industry queries',
    email: 'info@hevacraz.co.zw',
    address: '661 Lorraine Drive, Bluff Hill, Harare, Zimbabwe',
    phone: '+263 772 630 517 / +263 773 034 528',
  },
  {
    label: 'Platform Support',
    purpose: 'Technical issues and bug reports',
    email: 'support@hevacraz.co.zw',
  },
];

export default function AboutPage() {
  const [openLegal, setOpenLegal] = useState<number | null>(0);

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      {/* Section 1: Hero */}
      <section
        className="pt-28 sm:pt-32 pb-16 sm:pb-20"
        style={{ backgroundColor: '#1C1917' }}
      >
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-[#D97706] text-xs font-semibold tracking-[0.24em] uppercase mb-4">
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
              className="flex items-center gap-4 rounded-lg border border-white/15 bg-white/5 p-6"
            >
              <div
                className="shrink-0 flex items-center justify-center w-12 h-12 rounded-md border border-white/25 text-xs font-semibold tracking-wider uppercase text-white"
              >
                NOU
              </div>
              <div>
                <p className="text-xs text-white/60 uppercase tracking-wider">Operating authority</p>
                <p className="text-sm font-semibold text-white mt-0.5">National Ozone Unit Zimbabwe</p>
              </div>
            </div>
            <div
              className="flex items-center gap-4 rounded-lg border border-white/15 bg-white/5 p-6"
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
                <p className="text-xs text-white/60 uppercase tracking-wider">Industry partner</p>
                <p className="text-sm font-semibold text-white mt-0.5">HEVACRAZ</p>
              </div>
            </div>
          </div>

          {/* Tag row */}
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-[11px] sm:text-xs font-medium text-white/70 uppercase tracking-[0.18em]">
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
            className="w-full rounded-lg border border-[#E5E0DB] object-cover aspect-[16/10] md:aspect-[21/9]"
          />
        </div>
      </section>

      {/* Section 2: Our purpose */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Why the Platform Exists
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PURPOSE.map((item) => (
              <Card key={item.title}>
                <CardIcon>{item.icon}</CardIcon>
                <CardTitle>{item.title}</CardTitle>
                <CardBody>{item.body}</CardBody>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Institutional structure */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Who Runs the Platform
            </h2>
            <p className="mt-4 text-gray-600 leading-relaxed text-base">
              The National Ozone Unit, a regulatory authority, and HEVACRAZ, an industry body, run the platform together.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: NOU */}
            <Card padding="lg">
              <div className="flex items-start gap-4 mb-6">
                <CardIcon className="">
                  <Landmark />
                </CardIcon>
                <div>
                  <p className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    Regulatory authority
                  </p>
                  <h3 className="mt-1 text-lg font-semibold leading-snug" style={{ color: '#1C1917' }}>
                    The National Ozone Unit (NOU)
                  </h3>
                </div>
              </div>

              <dl className="space-y-5 text-sm">
                <div>
                  <dt className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    Operated by
                  </dt>
                  <dd className="mt-1.5 leading-6 text-gray-600">
                    Ministry of Environment, Climate and Wildlife
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    International mandate
                  </dt>
                  <dd className="mt-1.5 leading-6 text-gray-600">
                    UNEP, Multilateral Fund for the Implementation of the Montreal Protocol
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    Role on the platform
                  </dt>
                  <dd className="mt-1.5 leading-6 text-gray-600">
                    Regulatory authority, supply chain oversight, certification approval, grey market
                    enforcement and UNEP reporting.
                  </dd>
                </div>
              </dl>
            </Card>

            {/* Right: HEVACRAZ */}
            <Card padding="lg">
              <div className="flex items-start gap-4 mb-6">
                <CardIcon className="">
                  <Users />
                </CardIcon>
                <div>
                  <p className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    Industry partner
                  </p>
                  <h3 className="mt-1 text-lg font-semibold leading-snug" style={{ color: '#1C1917' }}>
                    HEVACRAZ
                  </h3>
                </div>
              </div>

              <dl className="space-y-5 text-sm">
                <div>
                  <dt className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    Full name
                  </dt>
                  <dd className="mt-1.5 leading-6 text-gray-600">
                    HVAC-R Association of Zimbabwe
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    Role
                  </dt>
                  <dd className="mt-1.5 leading-6 text-gray-600">
                    Professional body representing refrigeration and air-conditioning technicians,
                    engineers and training centres across Zimbabwe.
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold tracking-wider uppercase text-gray-500">
                    Role on the platform
                  </dt>
                  <dd className="mt-1.5 leading-6 text-gray-600">
                    Industry partner, technician registry, training and certification delivery and
                    professional standards.
                  </dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>
      </section>

      {/* Section 4: What the platform does */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#1C1917' }}>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              What the Platform Does
            </h2>
            <p className="mt-4 text-base text-white/70 leading-relaxed">
              The five functions below run on a single database with shared authentication, so the NOU
              can see every handler, every certification and every refrigerant kilogram in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
            {PLATFORM_CAPABILITIES.map((item, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              const spanClass =
                idx < 3
                  ? 'lg:col-span-2'
                  : 'lg:col-span-3';
              const mdSpanClass = idx === 2 ? 'md:col-span-2' : '';
              return (
                <Card
                  key={item.title}
                  as="article"
                  tone="dark"
                  className={`!border-white/20 ${mdSpanClass} ${spanClass}`}
                >
                  <CardIcon tone="dark">{item.icon}</CardIcon>
                  <CardEyebrow tone="dark">
                    {num} / {item.eyebrow}
                  </CardEyebrow>
                  <CardTitle tone="dark">{item.title}</CardTitle>
                  <CardBody tone="dark">{item.body}</CardBody>
                </Card>
              );
            })}
          </div>

        </div>
      </section>

      <PlatformOverview />

      {/* Section 5: Legal and regulatory framework */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Legal and Regulatory Framework
            </h2>
          </div>

          <ul className="space-y-4">
            {LEGAL_FRAMEWORK.map((item, idx) => {
              const open = openLegal === idx;
              return (
                <li key={item.title}>
                  <div
                    className="overflow-hidden rounded-lg border border-[#E5E0DB] bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenLegal(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full px-6 py-5 text-left flex justify-between items-center gap-4 transition-colors hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309]"
                    >
                      <span className="flex items-center gap-4 min-w-0">
                        <span
                          aria-hidden="true"
                          className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#5A7D5A]/10 text-[#5A7D5A] [&>svg]:h-5 [&>svg]:w-5"
                        >
                          {item.icon}
                        </span>
                        <span
                          className="font-semibold text-base truncate"
                          style={{ color: '#1C1917' }}
                        >
                          {item.title}
                        </span>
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
                          {item.body}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-10 text-center text-sm text-gray-500">
            External references:{' '}
            <a
              href="https://ozone.unep.org/treaties/montreal-protocol"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
              style={{ color: '#B45309' }}
            >
              Montreal Protocol
              <ExternalLink className="h-3 w-3" />
            </a>
            {', '}
            <a
              href="https://www.unep.org/ozonaction"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold hover:underline"
              style={{ color: '#B45309' }}
            >
              UNEP OzonAction
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PARTNERS.map((p) => (
              <Card key={p.name}>
                <CardIcon>
                  {p.logo ? (
                    <Image src={p.logo} alt={p.name} width={24} height={24} className="h-5 w-5 rounded-full object-cover" />
                  ) : (
                    p.icon
                  )}
                </CardIcon>
                <CardEyebrow tone="default" className="!text-gray-500">{p.role}</CardEyebrow>
                <CardTitle as="p">{p.name}</CardTitle>
              </Card>
            ))}
          </div>

          <p className="mt-10 text-center text-sm text-gray-500 max-w-2xl mx-auto leading-relaxed">
            The platform supports Zimbabwe’s commitments under the Montreal Protocol and the Kigali
            Amendment.
          </p>
        </div>
      </section>

      {/* Section 7: Contact */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Contact
            </h2>
            <p className="mt-4 text-gray-600 leading-relaxed text-base">
              Send your question to the relevant desk.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CONTACTS.map((c) => (
              <Card key={c.email}>
                <CardIcon>
                  <Mail />
                </CardIcon>
                <CardEyebrow className="!text-gray-500">{c.label}</CardEyebrow>
                <CardTitle as="p">{c.purpose}</CardTitle>
                {'address' in c && c.address && (
                  <p className="mt-3 text-xs leading-5 text-gray-500">{c.address}</p>
                )}
                {'phone' in c && c.phone && (
                  <p className="mt-2 text-xs font-semibold text-gray-600">Tel: {c.phone}</p>
                )}
                <a
                  href={`mailto:${c.email}`}
                  className="mt-auto pt-5 inline-flex items-center text-sm font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2"
                  style={{ color: '#B45309' }}
                >
                  {c.email}
                </a>
              </Card>
            ))}
          </div>

          <div className="mt-10 flex flex-col sm:flex-row gap-3 sm:gap-4">
            <ButtonLink href="/verify-technician">Verify a Technician</ButtonLink>
            <ButtonLink href="/contact" variant="secondary">
              Contact Form
            </ButtonLink>
          </div>
        </div>
      </section>

      <FinalCTA />
    </div>
  );
}
