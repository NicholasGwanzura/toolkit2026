'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, ButtonLink } from '@/components/marketing/Button';
import { Card, CardBody, CardIcon, CardTitle } from '@/components/marketing/Card';
import Image from 'next/image';
import {
  CheckCircle,
  Landmark,
  UserCheck,
  Globe,
  Wrench,
  Mic,
  GitBranch,
  LayoutDashboard,
  QrCode,
  Search,
  Briefcase,
  ExternalLink,
  Pause,
  Play,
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
    eyebrow: 'For Technicians',
    body:
      'Digital certifications, AI safety guidance, refrigerant tracking, a job planner and client reports. Works on any device.',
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
    title: 'National Registry',
    body: 'Every certified refrigerant handler in Zimbabwe, verifiable by QR code.',
  },
  {
    icon: <Wrench />,
    title: 'Field Toolkit',
    body: 'Installation records, COC generation and refrigerant tracking for each job.',
  },
  {
    icon: <Mic />,
    title: 'Voice Assistant',
    body:
      'Safety guidance based on ASHRAE 15, ASHRAE 34 and UNEP-ASHRAE procedures.',
  },
  {
    icon: <GitBranch />,
    title: 'Supply Chain Tracking',
    body: 'Refrigerant tracked from approved supplier to technician to field use.',
  },
  {
    icon: <LayoutDashboard />,
    title: 'NOU Compliance Dashboard',
    body: 'Regulatory oversight and automated UNEP reporting.',
  },
  {
    icon: <QrCode />,
    title: 'Certifications',
    body: 'Digital, QR-verified certificates that replace paper.',
  },
];

const PARTNERS = [
  { icon: <Landmark />, name: 'National Ozone Unit Zimbabwe' },
  { logo: '/logos/hevacraz-logo.jpeg', name: 'HEVACRAZ' },
  { icon: <Globe />, name: 'UNEP OzonAction' },
  { logo: '/logos/ministry-of-environment.jpeg', name: 'Ministry of Environment, Climate and Wildlife' },
  { icon: <Briefcase />, name: 'Multilateral Fund for the Implementation of the Montreal Protocol' },
];

const INSTITUTIONAL_LINKS: {
  label: string;
  href: string;
  external?: boolean;
}[] = [
  { label: 'About the Platform', href: '/about' },
  { label: 'Verify a Technician', href: '/verify-technician' },
  { label: 'HEVACRAZ', href: '/membership' },
  { label: 'UNEP OzonAction', href: 'https://www.unep.org/ozonaction', external: true },
  { label: 'Contact', href: '/contact' },
];

export default function HomePage() {
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  // How far the carousel has got: slides up to the next one are loaded, and stay loaded so they can fade out.
  const [loadedSlides, setLoadedSlides] = useState(2);

  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveHeroSlide((current) => {
        const next = (current + 1) % HERO_SLIDES.length;
        setLoadedSlides((loaded) => Math.max(loaded, next + 2));
        return next;
      });
    }, 5500);

    return () => window.clearInterval(timer);
  }, [paused]);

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

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 sm:py-36 md:py-40">
          <div className="max-w-5xl">
            <p className="text-[#D97706] text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase mb-5">
              National Ozone Unit Platform
            </p>

            <h1 className="text-4xl leading-tight sm:text-5xl md:text-6xl font-bold text-white mb-5 sm:mb-6 tracking-tight text-balance">
              Zimbabwe’s <span className="whitespace-nowrap">HVAC-R</span> Registration System
            </h1>
            <p className="text-white/80 text-base sm:text-lg md:text-xl mb-8 sm:mb-10 leading-relaxed max-w-2xl">
              Check that a refrigeration or air-conditioning technician is registered, apply to join,
              or sign in to your account. Operated by the National Ozone Unit. Supported by HEVACRAZ.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <ButtonLink href="/verify-technician" variant="inverse" size="lg">
                Check a Technician
              </ButtonLink>
              <ButtonLink href="/join" variant="inverse-outline" size="lg">
                Register
              </ButtonLink>
              <ButtonLink href="/login" variant="inverse-outline" size="lg">
                Sign In
              </ButtonLink>
            </div>

            <p className="mt-5 text-xs sm:text-sm text-white/60 tracking-wide">
              Aligned with the Kigali Amendment, the Montreal Protocol and SI 49 of 2023
            </p>

            <Button
              variant="inverse-outline"
              onClick={() => setPaused((value) => !value)}
              className="mt-4 motion-reduce:hidden"
            >
              {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
              {paused ? 'Play Photos' : 'Pause Photos'}
            </Button>

          </div>
        </div>

        {/* Institutional trust bar */}
        <div className="absolute bottom-0 left-0 right-0 z-10 border-t border-white/10 bg-black/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] sm:text-xs font-medium text-white/70 uppercase tracking-[0.18em]">
              {HERO_TAGS.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-[#D97706] shrink-0" />
                  {tag}
                </span>
              ))}
            </div>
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {WHY.map((w) => (
              <Card key={w.eyebrow}>
                <CardIcon>{w.icon}</CardIcon>
                <CardTitle as="p">{w.eyebrow}</CardTitle>
                <CardBody>{w.body}</CardBody>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 sm:py-24" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              What the Platform Includes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <Card key={f.title}>
                <CardIcon>{f.icon}</CardIcon>
                <CardTitle>{f.title}</CardTitle>
                <CardBody>{f.body}</CardBody>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Backed By */}
      <section className="py-16 sm:py-20" style={{ backgroundColor: '#ffffff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
              Institutions
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {PARTNERS.map((p) => (
              <Card key={p.name} className="gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#5A7D5A]/10 text-[#5A7D5A] [&>svg]:h-5 [&>svg]:w-5">
                  {p.logo ? (
                    <Image src={p.logo} alt={p.name} width={20} height={20} className="h-5 w-5 rounded-full object-cover" />
                  ) : (
                    p.icon
                  )}
                </span>
                <p className="text-sm font-semibold leading-snug text-[#1C1917]">{p.name}</p>
              </Card>
            ))}
          </div>

          <p className="mt-8 text-center text-xs sm:text-sm text-gray-500 max-w-2xl mx-auto leading-relaxed">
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
              <p className="text-[#D97706] text-xs font-semibold tracking-[0.24em] uppercase mb-4">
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
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/50 mb-5">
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
