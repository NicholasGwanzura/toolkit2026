'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardBody, CardGrid, CardHeader, CardMeta, CardTitle } from '@/components/marketing/Card';
import Image from 'next/image';
import {
  Landmark,
  UserCheck,
  Globe,
  Search,
  Briefcase,
  ExternalLink,
  ArrowUpRight,
  Calculator,
  ShoppingCart,
  ShieldCheck,
  CalendarCheck,
  Award,
  GraduationCap,
} from 'lucide-react';

const HERO_TAGS = [
  'NOU Operated',
  'UNEP Aligned',
  'Montreal Protocol',
  'Kigali Amendment',
  'SI 49 of 2023',
];

const HERO_SLIDES = [
  {
    src: '/images/hero/zimbabwe-hvac-rooftop.webp',
    alt: 'Zimbabwean HVAC technician inspecting rooftop units in Harare',
    label: 'Harare Rooftop',
  },
  {
    src: '/images/hero/zimbabwe-cold-chain-market.webp',
    alt: 'Zimbabwean refrigeration technician checking a market cold room',
    label: 'Cold Chain',
  },
  {
    src: '/images/hero/zimbabwe-hvac-training.webp',
    alt: 'Zimbabwean HVAC-R trainees reviewing an air conditioning training rig',
    label: 'Skills Training',
  },
];

const WHY = [
  {
    icon: <Landmark />,
    eyebrow: 'For the NOU',
    body:
      'Oversight of every authorised HFC and HCFC handler in Zimbabwe, automatically generated UNEP reports, grey market detection and supply chain enforcement.',
  },
  {
    icon: <UserCheck />,
    eyebrow: 'For the RAC Industry',
    body:
      'Technicians, students and suppliers on one platform: digital certifications, training, refrigerant tracking from supplier to site, a job planner and client reports. Works on any device.',
  },
  {
    icon: <Globe />,
    eyebrow: 'For Zimbabwe',
    body:
      'Environmental compliance, less illegal venting, traceable refrigerant consumption and reporting under the Montreal Protocol.',
  },
];

const FEATURES = [
  {
    icon: <Search />,
    title: 'Get Found and Trusted',
    tag: 'Registry',
    body: 'Your name on the National Registry and a QR-verified digital certificate show clients and suppliers you are certified. One scan and they know they can hire you or sell to you.',
  },
  {
    icon: <ShoppingCart />,
    title: 'Buy Refrigerant Without Delays',
    tag: 'Suppliers',
    body: 'Approved suppliers check your registration at the counter, so legitimate purchases go through first time.',
  },
  {
    icon: <CalendarCheck />,
    title: 'Plan and Track Every Job',
    tag: 'Job Planner',
    body: 'Schedule service visits, keep an equipment register for each client and issue Certificates of Conformity for commercial and industrial jobs from the job record.',
  },
  {
    icon: <Calculator />,
    title: 'Commercial Refrigeration Sizing Tool',
    tag: 'Tool',
    body: 'Size cold rooms and freezers, choose matching equipment and give your client a PDF report.',
  },
  {
    icon: <ShieldCheck />,
    title: 'Compliance Without Paperwork',
    tag: 'Compliance',
    body: 'Your records feed the national reports, so meeting SI 49 of 2023 and Montreal Protocol duties takes no extra forms.',
  },
  {
    icon: <GraduationCap />,
    title: 'Education and Training Resources',
    tag: 'Training',
    body: 'Online courses, exam preparation, a technical library and training events to keep your skills current on low-GWP and flammable refrigerants.',
  },
  {
    icon: <Award />,
    title: 'Rewards for Compliance',
    tag: 'Rewards',
    body: 'Earn points for compliant job records, passed exams and completed training, and redeem them in the rewards catalogue.',
  },
];

// Each paired button opens one combined page for both roles.
const HERO_ROLE_PAIRS = [
  { label: 'RAC Technicians / Students', href: '/for-technicians-and-students' },
  { label: 'Suppliers / Contractors', href: '/for-suppliers-and-contractors' },
  // End users (clients hiring a technician) need no account: they check registration directly.
  { label: 'End Users', href: '/verify-technician' },
];

const PARTNERS = [
  { logo: '/logos/nou-seal.png', name: 'National Ozone Unit Zimbabwe', role: 'Regulator' },
  { logo: '/logos/hevacraz-logo.jpeg', name: 'HEVACRAZ', role: 'Industry association' },
  { logo: '/logos/ministry-of-environment.jpeg', name: 'Ministry of Environment, Climate and Wildlife', role: 'Parent ministry' },
  { logo: '/logos/unep-emblem.png', name: 'UNEP OzonAction', role: 'Technical support' },
  { icon: <Briefcase />, name: 'Multilateral Fund', role: 'Montreal Protocol funding' },
];

const INSTITUTIONAL_LINKS: {
  label: string;
  href: string;
  external?: boolean;
}[] = [
  { label: 'About the Platform', href: '/about' },
  { label: 'Find a Certified Technician', href: '/verify-technician' },
  { label: 'UNEP OzonAction', href: 'https://www.unep.org/ozonaction', external: true },
  { label: 'Contact', href: '/contact' },
];

export default function HomePage() {
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  // How far the carousel has got: slides up to the next one are loaded, and stay loaded so they can fade out.
  const [loadedSlides, setLoadedSlides] = useState(2);


  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveHeroSlide((current) => {
        const next = (current + 1) % HERO_SLIDES.length;
        setLoadedSlides((loaded) => Math.max(loaded, next + 2));
        return next;
      });
    }, 5500);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#ffffff' }}>
      {/* Hero */}
      <section className="relative min-h-[88vh] sm:min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          {HERO_SLIDES.map((slide, index) => (
            // A slide is fetched once the carousel is about to show it, so the page does not download every photo up front.
            index < loadedSlides ? (
              <Image
                key={slide.src}
                src={slide.src}
                alt={slide.alt}
                fill
                priority={index === 0}
                sizes="100vw"
                className={`object-cover object-center transition-opacity duration-1000 ${
                activeHeroSlide === index ? 'opacity-100' : 'opacity-0'
              }`}
              />
            ) : null
          ))}
          <div className="absolute inset-0 bg-black/75" />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-48 sm:pt-36 sm:pb-40 md:pt-40 md:pb-40">
          <div className="max-w-5xl">
            <p className="text-[#D97706] text-xs sm:text-sm font-semibold mb-5">
              National Ozone Unit Platform
            </p>

            <h1 className="text-4xl leading-tight sm:text-5xl md:text-6xl font-bold text-white mb-5 sm:mb-6 tracking-tight text-balance">
              Zimbabwe’s <span className="whitespace-nowrap">HVAC-R</span> Registration System
            </h1>
            <p className="text-white/80 text-base sm:text-lg md:text-xl mb-8 sm:mb-10 leading-relaxed max-w-2xl">
              Operated by the National Ozone Unit with industry support from HEVACRAZ. Aligned with the Kigali
              Amendment and Montreal Protocol obligations.
            </p>
            <div className="grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-[1fr_1fr_auto]">
              {HERO_ROLE_PAIRS.map((role, index) => {
                const solid = index === 0;
                return (
                  <Link
                    key={role.href}
                    href={role.href}
                    className={`flex min-h-14 items-center justify-center gap-1.5 border px-3 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D97706] sm:text-lg ${index === 2 ? 'sm:col-span-2 lg:col-span-1' : ''} ${
                      solid
                        ? 'border-[#F5F5F4] bg-[#F5F5F4] text-[#1C1917] hover:bg-white'
                        : 'border-white/60 text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="whitespace-nowrap">{role.label}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>

            <p className="mt-5 text-xs sm:text-sm text-white/60 tracking-wide">
              Aligned with the Kigali Amendment, the Montreal Protocol and SI 49 of 2023
            </p>

          </div>
        </div>

        {/* Institutional trust bar */}
        <div className="absolute bottom-0 left-0 right-0 z-10 border-t border-white/10 bg-black/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
            <ul aria-label="Regulatory framework" className="grid grid-cols-2 gap-px bg-white/10 sm:grid-cols-5">
              {HERO_TAGS.map((tag, index) => (
                <li
                  key={tag}
                  className={`flex items-center justify-center gap-2 bg-black whitespace-nowrap px-2 py-2.5 text-center text-xs font-semibold text-white/85 ${
                    index === HERO_TAGS.length - 1 && HERO_TAGS.length % 2 === 1 ? 'col-span-2 sm:col-span-1' : ''
                  }`}
                >
                  <span className="h-1.5 w-1.5 shrink-0 bg-[#D97706]" aria-hidden="true" />
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Why This Platform Exists */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Who the Platform Serves
            </h2>
          </div>

          <CardGrid cols={1} className="md:grid-cols-3">
            {WHY.map((w, i) => (
              <Card key={w.eyebrow} cell>
                <CardHeader icon={w.icon} index={i + 1} />
                <CardTitle as="p">{w.eyebrow}</CardTitle>
                <CardBody>{w.body}</CardBody>
              </Card>
            ))}
          </CardGrid>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Benefits of Registering
            </h2>
          </div>

          <CardGrid cols={3}>
            {FEATURES.map((f, i) => (
              <Card
                key={f.title}
                cell
                className={i === FEATURES.length - 1 && FEATURES.length % 3 === 1 ? 'sm:col-span-2 lg:col-span-3' : ''}
              >
                <CardHeader icon={f.icon} index={i + 1} />
                <CardTitle>{f.title}</CardTitle>
                <CardBody>{f.body}</CardBody>
                <CardMeta>{f.tag}</CardMeta>
              </Card>
            ))}
          </CardGrid>
        </div>
      </section>

      {/* Backed By */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Partners
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#57534E]">
              The registry is run by the National Ozone Unit under the Ministry of Environment, Climate and Wildlife,
              with HEVACRAZ reviewing applications for the industry. UNEP OzonAction and the Multilateral Fund support
              Zimbabwe’s work to phase down ozone-depleting and high-GWP refrigerants.
            </p>
          </div>

          <ul className="grid grid-cols-1 gap-px border border-[#E7E5E4] bg-[#E7E5E4] sm:grid-cols-2 lg:grid-cols-5">
            {PARTNERS.map((p, index) => (
              <li
                key={p.name}
                className={`flex items-center gap-3 bg-white p-4 lg:flex-col lg:items-start lg:p-5 ${
                  index === PARTNERS.length - 1 ? 'sm:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#E7E5E4] bg-[#FAFAF9] text-[#5A7D5A] [&>svg]:h-5 [&>svg]:w-5">
                  {p.logo ? (
                    <Image src={p.logo} alt="" width={36} height={36} className="h-9 w-9 rounded-full object-contain" />
                  ) : (
                    p.icon
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug text-[#1C1917]">{p.name}</span>
                  <span className="mt-0.5 block font-mono text-[11px] uppercase tracking-wide text-[#78716C]">{p.role}</span>
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-center text-xs sm:text-sm text-[#78716C] max-w-2xl mx-auto leading-relaxed">
            The platform supports Zimbabwe’s commitments under the Montreal Protocol and the Kigali
            Amendment.
          </p>
        </div>
      </section>

      {/* Institutional attribution band */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
            <div>
              <p className="text-[#D97706] text-xs font-semibold mb-4">
                Institutional attribution
              </p>
              <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-xl">
                This platform is operated by the National Ozone Unit (NOU) under the Ministry of
                Environment, Climate and Wildlife, with professional support from the HVAC-R
                Association of Zimbabwe (HEVACRAZ). It implements Zimbabwe’s obligations under the
                Montreal Protocol and the Kigali Amendment.
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-white/50 mb-5">
                Institutional links
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                {INSTITUTIONAL_LINKS.map((l) =>
                  l.external ? (
                    <li key={l.label}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-8 items-center gap-2 text-sm text-white/80 underline-offset-4 hover:text-white hover:underline transition-colors"
                      >
                        <span>{l.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ) : (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="inline-flex min-h-8 items-center text-sm text-white/80 underline-offset-4 hover:text-white hover:underline transition-colors"
                      >
                        <span>{l.label}</span>
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
