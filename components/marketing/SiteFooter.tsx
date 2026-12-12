import Link from 'next/link';
import Image from 'next/image';
import {
  BadgeCheck,
  BookOpen,
  ChevronRight,
  Briefcase,
  CalendarDays,
  FileCheck2,
  HelpCircle,
  Info,
  LogIn,
  Mail,
  MessageSquare,
  Phone,
  ShieldCheck,
  Store,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';

const COLUMNS: {
  heading: string;
  links: { href: string; label: string; icon: LucideIcon }[];
}[] = [
  {
    heading: 'Organisation',
    links: [
      { href: '/about', label: 'About', icon: Info },
      { href: '/membership', label: 'Membership', icon: Users },
      { href: '/training', label: 'Training', icon: CalendarDays },
      { href: '/contact', label: 'Contact', icon: MessageSquare },
    ],
  },
  {
    heading: 'Information',
    links: [
      { href: '/library', label: 'Resources', icon: BookOpen },
      { href: '/faq', label: 'FAQ', icon: HelpCircle },
      { href: '/for-businesses', label: 'For Businesses', icon: Briefcase },
      { href: '/for-suppliers', label: 'For Suppliers', icon: Store },
    ],
  },
  {
    heading: 'Portal',
    links: [
      { href: '/login', label: 'Sign In', icon: LogIn },
      { href: '/join', label: 'Join', icon: UserPlus },
      {
        href: '/verify-technician',
        label: 'Verify a Technician',
        icon: BadgeCheck,
      },
      { href: '/verify-coc', label: 'Verify a CoC', icon: FileCheck2 },
    ],
  },
];

const linkClass =
  'inline-flex min-h-8 cursor-pointer items-center text-sm text-gray-300 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C1917]';

const smallLinkClass =
  'inline-flex min-h-8 cursor-pointer items-center underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C1917]';

const CONTACTS: {
  label: string;
  icon: LucideIcon;
  links: { href: string; text: string }[];
}[] = [
  {
    label: 'General',
    icon: Mail,
    links: [{ href: 'mailto:info@hevacraz.co.zw', text: 'info@hevacraz.co.zw' }],
  },
  {
    label: 'Compliance',
    icon: ShieldCheck,
    links: [
      {
        href: 'mailto:compliance@hevacraz.co.zw',
        text: 'compliance@hevacraz.co.zw',
      },
    ],
  },
  {
    label: 'Phone',
    icon: Phone,
    links: [
      { href: 'tel:+263772630517', text: '+263 772 630 517' },
      { href: 'tel:+263773034528', text: '+263 773 034 528' },
    ],
  },
  {
    label: 'National Ozone Unit',
    icon: Phone,
    links: [{ href: 'tel:+263778410281', text: '+263 778 410 281' }],
  },
];

const headingClass = 'mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-gray-400';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 text-white" style={{ backgroundColor: '#1C1917' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="sr-only">Site Footer</h2>

        {/* Brand row */}
        <div className="flex flex-col gap-6 py-12 md:flex-row md:items-center md:justify-between md:gap-12">
          <Link href="/" className="inline-flex shrink-0 items-center gap-3" aria-label="HEVACRAZ home">
            <Image
              src="/logos/ministry-of-environment.jpeg"
              alt="Ministry of Environment, Climate and Wildlife"
              width={44}
              height={44}
              className="h-11 w-11 rounded-full object-cover"
            />
            <span className="h-8 w-px bg-white/20" aria-hidden="true" />
            <Image
              src="/logos/hevacraz-logo.jpeg"
              alt="HEVACRAZ"
              width={44}
              height={44}
              className="h-11 w-11 rounded-full object-cover"
            />
            <span className="ml-1 text-lg font-bold tracking-tight">HEVACRAZ</span>
          </Link>
          <p className="max-w-2xl text-sm leading-relaxed text-gray-300 md:text-right">
            Heating, Ventilation, Air Conditioning and Refrigeration Association of Zimbabwe. A HEVACRAZ project with
            the National Ozone Unit, Ministry of Environment, Climate and Wildlife, supported by UNEP OzonAction.
          </p>
        </div>

        {/* Columns: every heading starts on the same line */}
        <div className="grid grid-cols-1 gap-10 border-t border-white/10 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          <div>
            <h3 className={headingClass}>Contact</h3>
            <dl className="space-y-3">
              {CONTACTS.map((c) => (
                <div key={c.label} className="flex gap-3">
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white/5 text-[#A3BFA3]"
                    aria-hidden="true"
                  >
                    <c.icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-xs text-gray-500">{c.label}</dt>
                    <dd className="flex flex-col">
                      {c.links.map((l) => (
                        <a key={l.href} href={l.href} className={linkClass}>
                          {l.text}
                        </a>
                      ))}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <nav aria-label="Footer" className="contents">
            {COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className={headingClass}>{col.heading}</h3>
                <ul className="space-y-1">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={`${linkClass} group gap-2.5`}>
                        <l.icon className="h-4 w-4 shrink-0 text-[#A3BFA3]" aria-hidden="true" />
                        {l.label}
                        <ChevronRight
                          className="ml-auto h-3.5 w-3.5 shrink-0 text-gray-500 transition-colors group-hover:text-[#D97706]"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-xs text-gray-400 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} HEVACRAZ. All rights reserved.</p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <li>
              <Link href="/privacy" className={smallLinkClass}>
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={smallLinkClass}>
                Terms
              </Link>
            </li>
            <li>
              <Link href="/privacy#cookies" className={smallLinkClass}>
                Cookies
              </Link>
            </li>
            <li>
              <a
                href="https://spiritusglobal.tech"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Developer: Spiritus (opens in a new tab)"
                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs text-gray-400 transition-colors hover:border-amber-400/50 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C1917]"
              >
                <span>Developer</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-gray-200">Spiritus</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
