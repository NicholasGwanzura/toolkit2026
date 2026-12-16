'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useRefrigerant } from '@/lib/api';
import { refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { describeSafetyClass, safetyClassFor, SAFETY_BADGE_STYLES } from '@/lib/common-refrigerants';
import { handlingPrecautions } from '@/lib/refrigerantIntelligence';
import { DetailList, type DetailItem } from '@/components/ui/DetailList';
import { BADGE_SIZE } from '@/components/ui/compact';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-[#E5E0DB] bg-white p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-bold text-[#1C1917]">{title}</h2>
      {children}
    </section>
  );
}

const text = (value: string | null | undefined) => (value && value.trim() ? value : '—');
const list = (values: string[] | null | undefined) => (values && values.length > 0 ? values.join(', ') : '—');

export default function RefrigerantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: r, isLoading, error } = useRefrigerant(Number(id));

  if (isLoading) {
    return <div className="p-8 text-sm text-[#78716C]">Loading refrigerant details…</div>;
  }

  if (error || !r) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-[#78716C]">Refrigerant not found.</p>
        <Link href="/refrigerants" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#B45309]">
          <ArrowLeft className="h-4 w-4" /> Back to Database
        </Link>
      </div>
    );
  }

  const safetyClass = safetyClassFor(r);
  const meaning = safetyClass ? describeSafetyClass(safetyClass) : undefined;
  const components = r.components ?? [];
  const hsCodes = [r.hsCode2017 && `${r.hsCode2017} (2017)`, r.hsCode2022 && `${r.hsCode2022} (2022)`].filter(Boolean).join(', ');

  const general: DetailItem[] = [
    { label: 'ASHRAE Designation', value: text(r.ashraeCode), mono: true },
    { label: 'Chemical Type', value: text(r.chemicalType) },
    { label: 'CAS Number', value: text(r.casCode), mono: true },
    {
      label: 'Components',
      value: components.length > 0
        ? (
            <ul className="space-y-0.5">
              {components.map((c) => (
                <li key={c.component} className="font-mono text-[13px]">
                  {c.component}{c.percent !== null ? ` — ${c.percent}%` : ''}
                </li>
              ))}
            </ul>
          )
        : '—',
    },
    { label: 'Common Trade Names', value: list(r.commonTradeNameList) },
    { label: 'HS Codes', value: text(hsCodes), mono: true },
  ];

  const performance: DetailItem[] = [
    { label: 'Temperature Range', value: text(r.temperatureRange) },
    { label: 'Temperature Glide', value: text(r.temperatureGlide) },
  ];

  const environment: DetailItem[] = [
    { label: 'Ozone Depleting Potential (ODP)', value: text(r.odp), mono: true },
    { label: 'Global Warming Potential (GWP)', value: text(r.gwp), mono: true },
    { label: 'GWP Source', value: text(r.gwpSource) },
    { label: 'Kigali Amendment GWP', value: text(r.kigaliGwpValue), mono: true },
    { label: 'Kigali GWP Source', value: text(r.kigaliGwpSource) },
    {
      label: 'Safety Class',
      value: safetyClass
        ? `${safetyClass}${meaning ? ` — ${meaning.toxicity}, ${meaning.flammability.toLowerCase()}` : ''}`
        : text(r.ashraeSafetyGroup),
      mono: !safetyClass,
    },
    { label: 'Dangers', value: text(r.dangers) },
  ];

  const usage: DetailItem[] = [
    { label: 'Main Usage', value: text(r.mainUsage) },
    { label: 'Controlled Under the Montreal Protocol', value: r.isCtrlMontrealProtocol === null ? '—' : r.isCtrlMontrealProtocol ? 'Yes' : 'No' },
    { label: 'Montreal Protocol Controls', value: text(r.montrealControls) },
    { label: 'Montreal Protocol Annex', value: text(r.annexGroupName) },
  ];

  return (
    <div className="space-y-6">
      <Link href="/refrigerants" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]">
        <ArrowLeft className="h-4 w-4" /> Back to Database
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-mono text-3xl font-bold text-[#1C1917]">{refrigerantLabel(r)}</h1>
          <p className="mt-1 text-[#78716C]">{r.odsName}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {safetyClass && <span className={`${BADGE_SIZE} border-transparent ${SAFETY_BADGE_STYLES[safetyClass]}`}>{safetyClass}</span>}
          {(r.gascardLogos ?? []).map((logo) => (
            <span key={logo} className={`${BADGE_SIZE} border-[#E5E0DB] bg-[#F7F4EF] text-[#57534E]`}>{logo}</span>
          ))}
        </div>
      </div>

      <Section title="General Characteristics"><DetailList items={general} columns={2} /></Section>
      <Section title="Performance"><DetailList items={performance} columns={2} /></Section>
      <Section title="Environmental and Safety Impact"><DetailList items={environment} columns={2} /></Section>
      <Section title="Main Usage and Controls"><DetailList items={usage} columns={2} /></Section>

      <Section title="Safe Handling">
        {safetyClass ? (
          <>
            <ul className="list-disc space-y-1 pl-5 text-sm text-[#1C1917]">
              {handlingPrecautions(safetyClass).map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className="mt-3 text-sm text-[#57534E]">
              Treat this as a pre-job prompt. Always follow the cylinder label, the safety data sheet and the equipment maker&apos;s instructions.
            </p>
          </>
        ) : (
          <p className="text-sm font-semibold text-[#B45309]">No safety class on record. Check the cylinder label and safety data sheet before handling.</p>
        )}
      </Section>

      <p className="font-mono text-xs text-[#78716C]">Source: UNEP OzonAction Gas Card / WhatGas</p>
    </div>
  );
}
