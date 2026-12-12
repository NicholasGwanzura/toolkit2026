import { Card, CardBody, CardIcon, CardTitle } from '@/components/marketing/Card';
import { Award, Cpu, Users } from 'lucide-react';

const STATS = [
  { v: '10', l: 'Zimbabwe provinces covered' },
  { v: '34', l: 'Modules across three systems' },
  { v: '6', l: 'User roles for different stakeholders' },
  { v: '100%', l: 'Compliance reporting automated for UNEP submission' },
];

const PLATFORMS = [
  {
    icon: <Users />,
    name: 'HEVACRAZ',
    sub: 'HVAC-R Association of Zimbabwe',
    body: 'Registry, training and field tools for the country’s refrigeration and air-conditioning trade.',
  },
  {
    icon: <Cpu />,
    name: 'RAC Field Companion',
    sub: 'AI field assistant for technicians',
    body: 'Safety guidance, sizing and job-planning support based on ASHRAE and UNEP documentation.',
  },
  {
    icon: <Award />,
    name: 'CertifyZim',
    sub: 'Digital certification',
    body: 'QR-verified, tamper-proof certificates and COCs aligned with UNEP and NOU submission formats.',
  },
];

/** How the platform is put together, and its scope. Background reading, so it lives on the About page. */
export function PlatformOverview() {
  return (
    <>
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-3xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
              How the Platform Is Built
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PLATFORMS.map((p) => (
              <Card key={p.name}>
                <CardIcon>{p.icon}</CardIcon>
                <CardTitle>{p.name}</CardTitle>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#5A7D5A]">{p.sub}</p>
                <CardBody>{p.body}</CardBody>
              </Card>
            ))}
          </div>
          <p className="mt-10 text-sm text-gray-600 max-w-3xl leading-relaxed">
            The three systems share one database, one sign-in and one deployment, so the NOU can see
            every handler, every certification and every refrigerant kilogram in one place.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-[#1C1917]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="mb-10 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            The Scope of the Platform
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS.map((s) => (
              <div key={s.l}>
                <p className="text-4xl sm:text-5xl font-bold text-white tracking-tight">{s.v}</p>
                <p className="mt-3 text-xs text-white/70 uppercase tracking-[0.18em] leading-relaxed">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
