'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/marketing/Button';
import { RoleSections, type RolePageProps } from '@/components/marketing/RolePage';

export type CombinedRole = { id: string; name: string; page: RolePageProps };

type Props = {
  eyebrow: string;
  heading: string;
  lead: string;
  roles: [CombinedRole, CombinedRole];
  closing: { title: string; body: string };
};

const MONO = 'font-mono text-[11px] font-medium uppercase tracking-[0.08em]';

const SECTION_TITLES = {
  benefits: 'Benefits',
  steps: 'How You Can Register',
};

function reviewTime(note?: string) {
  const match = note?.match(/(?:about |up to )?\d+ working days/i);
  if (!match) return 'Review time on application';
  return match[0].charAt(0).toUpperCase() + match[0].slice(1);
}

export function CombinedRolePage({ eyebrow, heading, lead, roles, closing }: Props) {
  const [activeId, setActiveId] = useState(roles[0].id);

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.replace('#', '');
      if (roles.some((r) => r.id === hash)) setActiveId(hash);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [roles]);

  const select = (id: string) => {
    setActiveId(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  const active = roles.find((r) => r.id === activeId) ?? roles[0];
  const { image } = roles[0].page;

  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      <section className="pt-28 sm:pt-32 pb-16 sm:pb-20" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-10 lg:grid-cols-2 lg:gap-14 items-center">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D97706]/60 bg-[#D97706]/15 px-3 py-1 text-xs font-semibold text-[#FBBF24]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
              {eyebrow}
            </p>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white leading-tight tracking-tight max-w-3xl">
              {heading}
            </h1>
            <p className="mt-5 text-white/75 text-base sm:text-lg max-w-2xl leading-relaxed">{lead}</p>
          </div>
          <Image
            src={image.src}
            alt={image.alt}
            width={1920}
            height={1071}
            sizes="(min-width: 1024px) 560px, 100vw"
            priority
            className="w-full border border-white/15 object-cover aspect-[16/10]"
          />
        </div>
      </section>

      <section className="border-b py-12 sm:py-16" style={{ borderColor: '#E5E0DB' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
            Choose Your Role
          </h2>
          <p className="mt-1 text-sm text-[#78716C]">Select a role to see what it includes.</p>
          <ul className="mt-5 grid grid-cols-1 gap-px border border-[#E5E0DB] bg-[#E5E0DB] sm:grid-cols-2">
            {roles.map((role) => {
              const isActive = role.id === active.id;
              return (
                <li key={role.id} className="flex">
                  <button
                    type="button"
                    id={`role-btn-${role.id}`}
                    aria-pressed={isActive}
                    aria-controls="role-panel"
                    onClick={() => select(role.id)}
                    className={`flex w-full flex-col items-start gap-2 min-w-0 p-6 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D97706] sm:p-7 ${
                      isActive ? 'bg-[#1C1917] text-white' : 'bg-white text-[#1C1917] hover:bg-[#F7F4EF]'
                    }`}
                  >
                    <span className={`${MONO} ${isActive ? 'text-[#D6D3D1]' : 'text-[#B45309]'}`}>
                      Review: {reviewTime(role.page.stepsNote)}
                    </span>
                    <span className="text-lg font-semibold leading-snug">{role.name}</span>
                    <span className={`text-sm leading-6 ${isActive ? 'text-[#D6D3D1]' : 'text-[#78716C]'}`}>
                      {role.page.lead}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <div id="role-panel" role="region" aria-labelledby={`role-btn-${active.id}`} className="scroll-mt-24">
        <RoleSections
          features={active.page.features}
          benefits={active.page.benefits}
          steps={active.page.steps}
          stepsNote={active.page.stepsNote}
          register={active.page.register}
          signInHref={active.page.signInHref}
          showActions
          titles={SECTION_TITLES}
        />
      </div>

      <section className="py-16 sm:py-20 text-white" style={{ backgroundColor: '#1C1917' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4 tracking-tight">{closing.title}</h2>
          <p className="text-base text-gray-300 mb-8 max-w-xl mx-auto leading-relaxed">{closing.body}</p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
            {roles.map((role, i) => (
              <ButtonLink key={role.id} href={role.page.register.href} variant={i === 0 ? 'inverse' : 'inverse-outline'} size="lg">
                {role.page.register.label}
              </ButtonLink>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
