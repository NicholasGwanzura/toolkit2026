import { Award, Cpu, Users } from 'lucide-react';

const STATS = [
  { v: '10', l: 'Zimbabwe provinces covered' },
  { v: '34', l: 'Modules across three integrated systems' },
  { v: '6', l: 'User roles for different stakeholders' },
  { v: '100%', l: 'Compliance reporting automated for UNEP submission' },
];

const PLATFORMS = [
  {
    icon: <Users className="h-6 w-6" />,
    name: 'HEVACRAZ',
    sub: 'HVAC-R Association of Zimbabwe',
    body: 'Registry, training, and field tools for the country’s refrigeration and air-conditioning trade.',
  },
  {
    icon: <Cpu className="h-6 w-6" />,
    name: 'RAC Field Companion',
    sub: 'AI-powered field intelligence for technicians',
    body: 'Safety guidance, sizing, and job-planning support grounded in ASHRAE and UNEP documentation.',
  },
  {
    icon: <Award className="h-6 w-6" />,
    name: 'CertifyZim',
    sub: 'Digital certification engine',
    body: 'QR-verified, tamper-proof certificates and COCs aligned with UNEP and NOU submission formats.',
  },
];

/** How the platform is put together, and its scope. Background reading, so it lives on the About page. */
export function PlatformOverview() {
  return (
    <>
      <section className="py-20 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14 max-w-3xl mx-auto">
            <p className="text-[#B45309] text-xs font-semibold tracking-[0.24em] uppercase mb-3">Architecture</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917]">
              Three integrated platforms, one unified system
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {PLATFORMS.map((p) => (
              <div key={p.name} className="rounded-lg border border-[#E5E0DB] p-7 sm:p-8">
                <div className="mb-6 inline-flex bg-[#FAFAF9] p-3 text-[#5A7D5A]">{p.icon}</div>
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#1C1917]">{p.name}</h3>
                <p className="mt-1 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#B45309]">{p.sub}</p>
                <p className="mt-4 text-sm sm:text-[15px] text-gray-700 leading-relaxed">{p.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 text-center text-sm text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Built on a single database, unified authentication, and one deployment, so the NOU sees
            every handler, every certification, and every refrigerant kilogram in one view.
          </p>
        </div>
      </section>

      <section className="py-20 sm:py-24 bg-[#1C1917]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="mb-12 text-center text-3xl sm:text-4xl font-bold tracking-tight text-white">
            The scope of the platform
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center">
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
