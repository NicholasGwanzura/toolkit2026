'use client';

import Link from 'next/link';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { useOccupationalAccidents } from '@/lib/api';

/** Reports show the totals; the work of triaging them lives on the Accidents page. */
export function AccidentSummary() {
  const { data, error } = useOccupationalAccidents();
  const open = data?.filter((a) => (a.status ?? 'Open') !== 'Closed') ?? [];
  const serious = open.filter((a) => a.severity === 'Critical' || a.severity === 'High').length;

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E0DB] bg-white p-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" aria-hidden="true" />
        <div>
          <h2 className="text-base font-semibold text-[#1C1917]">Occupational Accidents</h2>
          <p className="mt-0.5 text-sm text-[#57534E]">
            {error ? 'The accident figures could not be loaded.'
              : !data ? 'Loading…'
              : `${data.length} reported in total, ${open.length} still open (${serious} critical or high).`}
          </p>
        </div>
      </div>
      <Link href="/admin/accidents" className="inline-flex items-center gap-1 text-sm font-semibold text-[#B45309] hover:underline">
        Review Accidents <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
