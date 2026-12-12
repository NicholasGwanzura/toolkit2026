'use client';

import Link from 'next/link';
import { RefrigerantIntelligencePanel } from '@/components/RefrigerantIntelligencePanel';

const QUICK_LOOKUPS = [
  { code: 'R-290', label: 'Propane', safety: 'A3 — Higher flammability' },
  { code: 'R-32', label: 'Difluoromethane', safety: 'A2L — Mildly flammable' },
  { code: 'R-744', label: 'CO₂', safety: 'A1 — Non-flammable, high pressure' },
  { code: 'R-717', label: 'Ammonia', safety: 'B2L — Toxic, mildly flammable' },
];

export default function WhatGasPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1C1917]">WhatGas</h1>
        <p className="mt-1 max-w-2xl text-sm text-gray-600">
          Safety class and pre-job controls for a refrigerant. For full records and filters, see the{' '}
          <Link href="/refrigerants" className="font-semibold text-[#b45309] underline underline-offset-2">Refrigerant Catalogue</Link>.
        </p>
      </div>

      {/* Quick lookup chips */}
      <div className="rounded-lg border border-[#E5E0DB] bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 mb-3">
          Quick lookups
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {QUICK_LOOKUPS.map((r) => (
            <a
              key={r.code}
              href={`#whatgas-search-${r.code}`}
              onClick={(e) => {
                e.preventDefault();
                const input = document.querySelector<HTMLInputElement>('input[aria-label="Search refrigerant by code"]');
                if (input) {
                  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
                  setter?.call(input, r.code);
                  input.dispatchEvent(new Event('input', { bubbles: true }));
                  input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }}
              className="border border-[#E5E0DB] bg-white px-3 py-2.5 text-left text-sm hover:border-[#D97706] hover:bg-[#FFF7ED] transition-colors"
            >
              <p className="font-semibold" style={{ color: '#1C1917' }}>{r.code}</p>
              <p className="mt-0.5 text-xs text-gray-600">{r.label}</p>
              <p className="mt-1 text-xs text-gray-600">{r.safety}</p>
            </a>
          ))}
        </div>
      </div>

      {/* Main intelligence panel */}
      <RefrigerantIntelligencePanel initialCode="R-290" />
    </div>
  );
}
