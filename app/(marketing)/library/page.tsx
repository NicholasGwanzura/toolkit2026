import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Download, ExternalLink, Info } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Resources | HEVACRAZ',
  description:
    'Free downloadable guidance for refrigeration and air conditioning practitioners, from the HEVACRAZ, UNEP OzonAction and National Ozone Unit project.',
};

const PDF_HREF = '/downloads/commercial-refrigeration-installation-field-guide-zimbabwe.pdf';

const MODULES = [
  'Understanding commercial refrigeration installation and assembly',
  'Cooling load, system design and correct sizing',
  'Component selection, system layout and piping',
  'Installation and assembly good practices',
  'Refrigerant selection, management and first-charge planning',
  'Pressure testing, evacuation, charging and commissioning',
  'Energy efficiency and system performance',
  'Leak detection, servicing, maintenance and refrigerant recovery',
  'Guidance for commercial refrigeration end-users and customers',
  'Documentation, record keeping and compliance',
];

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2';

export default function LibraryPage() {
  return (
    <div style={{ backgroundColor: '#ffffff' }}>
      <section className="pt-28 sm:pt-32 pb-10 sm:pb-12 relative overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-[520px] h-[240px] opacity-[0.08] pointer-events-none blur-3xl"
          style={{ background: 'radial-gradient(closest-side, #5A7D5A, transparent 70%)' }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.24em]" style={{ color: '#5A7D5A' }}>
            Resources
          </p>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mt-3 tracking-tight leading-[1.08]" style={{ color: '#1C1917' }}>
            Guides and field references for RAC practitioners.
          </h1>
          <p className="mt-4 max-w-2xl text-gray-600 leading-relaxed text-base sm:text-lg">
            Free downloadable guidance from the HEVACRAZ, UNEP OzonAction and National Ozone Unit project.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-12">
        <section aria-labelledby="featured-guide">
          <div className="grid gap-8 rounded-2xl border p-6 sm:p-8 md:grid-cols-[minmax(0,280px)_1fr]" style={{ borderColor: '#E5E0DB' }}>
            <Image
              src="/downloads/commercial-refrigeration-field-guide-cover.jpg"
              alt="Cover of the Commercial Refrigeration Installation & Local Assembly technician field guide"
              width={700}
              height={906}
              className="h-auto w-full max-w-[280px] rounded-lg border shadow-sm"
              style={{ borderColor: '#E5E0DB' }}
              priority
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: '#5A7D5A' }}>
                Technician field guide · Zimbabwe
              </p>
              <h2 id="featured-guide" className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
                Commercial Refrigeration Installation &amp; Local Assembly
              </h2>
              <p className="mt-3 text-gray-600 leading-relaxed">
                A practical sequence for commercial refrigeration installation and assembly: calculate the cooling load, size and select the system, install it, pressure-test, evacuate, charge and commission it, then hand over complete records. Prepared for the HEVACRAZ, UNEP and National Ozone Unit project &lsquo;Strengthening of the Commercial Refrigeration Local Installation, Servicing and Assembly Sector for LVCs&rsquo;.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {['PDF · 3.5 MB', '30 pages', 'Free'].map((chip) => (
                  <li key={chip} className="rounded-full border px-3 py-1 text-xs font-semibold" style={{ borderColor: '#E5E0DB', color: '#1C1917' }}>
                    {chip}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-gray-600">
                For technicians, trainers, installation and assembly businesses, supervisors and project stakeholders.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href={PDF_HREF}
                  download
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 shadow-sm hover:shadow-md ${focusRing}`}
                  style={{ backgroundColor: '#1C1917' }}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download PDF
                </a>
                <a
                  href={PDF_HREF}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 rounded-lg border px-5 py-3.5 text-sm font-semibold transition-all duration-200 hover:bg-[#FAFAF9] ${focusRing}`}
                  style={{ borderColor: '#E5E0DB', color: '#1C1917' }}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Open in browser
                </a>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="whats-inside">
          <h2 id="whats-inside" className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: '#1C1917' }}>
            What&apos;s inside
          </h2>
          <ol className="mt-6 grid gap-3 sm:grid-cols-2">
            {MODULES.map((title, i) => (
              <li key={title} className="flex items-start gap-4 rounded-xl border p-4" style={{ borderColor: '#E5E0DB' }}>
                <span aria-hidden="true" className="text-lg font-bold tabular-nums" style={{ color: '#5A7D5A' }}>
                  {i + 1}
                </span>
                <span className="sr-only">Module {i + 1}: </span>
                <span className="font-medium" style={{ color: '#1C1917' }}>{title}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-gray-600 leading-relaxed">
            Also includes practical checklists and hold points, common failures, trainer and assessor guidance, Zimbabwe legal references (SI 49 of 2023), and printable field forms A–D.
          </p>
        </section>

        <aside className="flex gap-3 rounded-xl border p-5" style={{ borderColor: '#E5E0DB', backgroundColor: '#FAFAF9' }}>
          <Info className="mt-0.5 h-5 w-5 shrink-0" style={{ color: '#B45309' }} aria-hidden="true" />
          <p className="text-sm text-gray-700 leading-relaxed">
            Apply this guidance alongside Zimbabwean law (including SI 49 of 2023), applicable standards such as SAZS 1012:2019, manufacturer instructions and NOU direction. Laws and regulations are reviewed from time to time, so verify current requirements before work.
          </p>
        </aside>

        <section aria-labelledby="members-heading" className="rounded-xl border p-5" style={{ borderColor: '#E5E0DB' }}>
          <h2 id="members-heading" className="text-base font-bold" style={{ color: '#1C1917' }}>Members</h2>
          <p className="mt-1 text-sm text-gray-600">
            Signed-in technicians can find standards and handbook references on the portal Resources page.{' '}
            <Link href="/login?next=%2Fresources" className={`font-semibold underline rounded ${focusRing}`} style={{ color: '#1C1917' }}>
              Sign in for more references
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
