'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { ButtonLink } from '@/components/marketing/Button';
import { SELF_SIGNUP_OPEN } from '@/lib/signup-config';

const PRIMARY_LINKS = [
  { name: 'About', href: '/about' },
  { name: 'Events', href: '/training' },
  { name: 'FAQ', href: '/faq' },
  { name: 'Contact', href: '/contact' },
];

export function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navHeight, setNavHeight] = useState(72);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!navRef.current) return;
    // contentRect leaves out the nav's padding and bottom border, which put the drawer over the logos.
    const observer = new ResizeObserver(([entry]) => {
      setNavHeight(entry.target.getBoundingClientRect().height);
    });
    observer.observe(navRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [mobileMenuOpen]);

  // While the menu is open, focus moves into it and Tab cycles between it and the close button.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const toggle = menuButtonRef.current;
    const items = () => [toggle, ...Array.from(drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button') ?? [])].filter(
      (el): el is HTMLElement => el !== null,
    );
    items()[1]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        toggle?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = items();
      const index = list.indexOf(document.activeElement as HTMLElement);
      const next = index === -1 ? 0 : (index + (e.shiftKey ? -1 : 1) + list.length) % list.length;
      e.preventDefault();
      list[next]?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const navClass = scrolled
    ? 'fixed w-full z-50 transition-colors duration-300 bg-white border-b border-[#E5E0DB] py-3'
    : 'fixed w-full z-50 transition-colors duration-300 bg-white border-b border-[#E5E0DB] py-4';

  return (
    <>
      <nav ref={navRef} className={navClass} aria-label="Primary navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
              aria-label="HEVACRAZ home"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/logos/ministry-of-environment.jpeg"
                  alt="Ministry of Environment, Climate and Wildlife"
                  className="h-9 w-9 rounded-full object-cover"
                />
                <span className="h-7 w-px bg-gray-300" />
                <img
                  src="/logos/hevacraz-logo.jpeg"
                  alt="HEVACRAZ"
                  className="h-9 w-9 rounded-full object-cover"
                />
                <span className="text-lg font-bold tracking-tight text-[#1C1917]">HEVACRAZ</span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden lg:flex items-center gap-1">
              {PRIMARY_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative font-medium text-sm px-3 py-2 rounded-sm transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2 ${
                      active ? 'text-[#1C1917]' : 'text-[#1C1917]/80 hover:text-[#1C1917]'
                    }`}
                  >
                    {link.name}
                    <span
                      className={`pointer-events-none absolute left-3 right-3 -bottom-0.5 h-[2px] transition-all duration-300 ${
                        active ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                      }`}
                      style={{ backgroundColor: '#D97706', transformOrigin: 'left' }}
                    />
                  </Link>
                );
              })}

            </div>

            {/* Right CTAs (desktop). The homepage hero carries Join and Sign in, so its header offers verification. */}
            <div className="hidden lg:flex items-center gap-2">
              {pathname === '/' ? (
              <>
              <Link
                href="/login"
                className="font-medium text-sm px-3 py-2 rounded-sm transition-colors text-[#1C1917]/90 hover:text-[#1C1917] hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
              >
                Sign In
              </Link>
              <ButtonLink href="/verify-technician">Find a Certified Technician</ButtonLink>
              </>
              ) : (
              <>
              <Link
                href="/login"
                className="font-medium text-sm px-3 py-2 rounded-sm transition-colors text-[#1C1917]/90 hover:text-[#1C1917] hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
              >
                Sign In
              </Link>
              <ButtonLink href="/join">Join</ButtonLink>
              </>
              )}
            </div>

            {/* Mobile hamburger */}
            <div className="lg:hidden">
              <button
                ref={menuButtonRef}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="p-3 transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                style={{ color: '#1C1917' }}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-40 bg-black/40 animate-[fadeIn_180ms_ease-out]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            className="lg:hidden fixed left-0 right-0 z-50 bg-white border-t overflow-y-auto animate-[slideDown_220ms_ease-out]"
            style={{ top: navHeight, maxHeight: `calc(100vh - ${navHeight}px)` }}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div className="max-w-7xl mx-auto px-4 py-2">
              <ul className="divide-y divide-gray-100">
                {PRIMARY_LINKS.map((link) => {
                  const active = pathname === link.href;
                  return (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center justify-between py-4 font-medium text-base transition-colors ${
                          active ? 'text-[#B45309]' : 'text-[#1C1917]'
                        }`}
                      >
                        <span>{link.name}</span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Link
                    href="/verify-technician"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between py-4 font-medium text-base text-[#1C1917]"
                  >
                    <span>Find a Certified Technician</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between py-4 font-medium text-base text-[#1C1917]"
                  >
                    <span>Sign In</span>
                  </Link>
                </li>
              </ul>

              <div className="mt-3 grid grid-cols-1 gap-3 pb-5">
                <ButtonLink href="/join" onClick={() => setMobileMenuOpen(false)} fullWidth>
                  Join HEVACRAZ
                </ButtonLink>
                <ButtonLink
                  href={SELF_SIGNUP_OPEN.supplier ? '/supplier-register' : '/contact'}
                  onClick={() => setMobileMenuOpen(false)}
                  variant="secondary"
                  fullWidth
                >
                  {SELF_SIGNUP_OPEN.supplier ? 'Register as a Supplier' : 'Supplier Onboarding'}
                </ButtonLink>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
