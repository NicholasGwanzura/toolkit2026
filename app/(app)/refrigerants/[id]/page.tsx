'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, FlaskConical, ShieldAlert, FileText, Wrench, Image as ImageIcon } from 'lucide-react';
import { useRefrigerant } from '@/lib/api';
import { refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { describeSafetyClass, safetyClassFor, SAFETY_BADGE_STYLES } from '@/lib/common-refrigerants';
import { handlingPrecautions } from '@/lib/refrigerantIntelligence';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#57534E]">{label}</p>
      <p className="mt-1 text-sm font-medium text-[#1C1917]">{value || '—'}</p>
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof FlaskConical; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#E5E0DB] bg-white p-6 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-[#1C1917]">
        <Icon className="h-5 w-5 text-[#D97706]" />
        {title}
      </h2>
      {children}
    </div>
  );
}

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
        <Link href="/refrigerants" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#D97706]">
          <ArrowLeft className="h-4 w-4" /> Back to Catalogue
        </Link>
      </div>
    );
  }

  const safetyClass = safetyClassFor(r);
  const meaning = safetyClass ? describeSafetyClass(safetyClass) : undefined;

  return (
    <div className="space-y-6">
      <Link href="/refrigerants" className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]">
        <ArrowLeft className="h-4 w-4" /> Back to Catalogue
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[#1C1917]">{refrigerantLabel(r)}</h1>
          <p className="mt-1 text-[#78716C]">{r.odsName}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {r.ashraeSafetyGroup && (
            <span className={`px-2.5 py-1 text-xs font-bold ${safetyClass ? SAFETY_BADGE_STYLES[safetyClass] : 'bg-[#F5F5F4] text-[#44403C]'}`}>ASHRAE {r.ashraeSafetyGroup}</span>
          )}
          {r.isHFC && <span className="px-2.5 py-1 text-xs font-semibold bg-[#F5F5F4] text-[#44403C]">HFC</span>}
          {r.isHCFC && <span className="px-2.5 py-1 text-xs font-semibold bg-[#F5F5F4] text-[#44403C]">HCFC</span>}
          {r.isCFC && <span className="px-2.5 py-1 text-xs font-semibold bg-red-50 text-red-700">CFC</span>}
          {!r.isSingle && <span className="px-2.5 py-1 text-xs font-semibold bg-[#F5F5F4] text-[#57534E]">Blend</span>}
        </div>
      </div>

      <Section icon={ShieldAlert} title="Safety">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="ASHRAE Safety Group" value={safetyClass ?? r.ashraeSafetyGroup} />
          <Field label="Flammability" value={r.flammability || meaning?.flammability} />
          <Field label="Toxicity" value={r.toxicity || meaning?.toxicity} />
          <Field label="Hazard Symbols" value={r.dangerSymbol.length > 0 ? `${r.dangerSymbol.length} symbol(s)` : null} />
        </div>
        {safetyClass ? (
          <>
            <h3 className="mt-5 text-sm font-bold text-[#1C1917]">Handling Precautions</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#1C1917]">
              {handlingPrecautions(safetyClass).map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className="mt-3 text-sm text-[#57534E]">Always follow the cylinder label and the safety data sheet.</p>
          </>
        ) : (
          <p className="mt-4 text-sm font-semibold text-amber-800">No safety group on record. Check the cylinder label and safety data sheet before handling.</p>
        )}
      </Section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section icon={FlaskConical} title="General">
          <div className="grid grid-cols-2 gap-4">
            <Field label="ODS Name" value={r.odsName} />
            <Field label="ASHRAE Code" value={r.ashraeCode} />
            <Field label="Chemical Name" value={r.chemicalNameList.join(', ')} />
            <Field label="Chemical Type" value={r.chemicalType} />
            <Field label="Formula" value={r.formulaList.join(', ')} />
            <Field label="Alternative Formula" value={r.alternativeFormulaList.join(', ')} />
            <Field label="Trade Names" value={r.commonTradeNameList.join(', ')} />
            <Field label="Alternative Names" value={r.alternativeChemicalNameList.join(', ')} />
            <Field label="CAS Number" value={r.casCode} />
          </div>
        </Section>

        <Section icon={ShieldAlert} title="Environmental">
          <div className="grid grid-cols-2 gap-4">
            <Field label="GWP" value={r.gwp} />
            <Field label="GWP Source" value={r.gwpSource} />
            <Field label="ODP" value={r.odp} />
            <Field label="ODP Source" value={r.odpSource} />
            <Field label="Kigali GWP Value" value={r.kigaliGwpValue} />
            <Field label="Montreal Protocol Value" value={r.mpValue} />
          </div>
        </Section>

        <Section icon={FileText} title="Regulatory">
          <div className="grid grid-cols-2 gap-4">
            <Field label="HS Code" value={r.hsCode} />
            <Field label="HS Code 2017" value={r.hsCode2017} />
            <Field label="HS Code 2022" value={r.hsCode2022} />
            <Field label="UN Number" value={r.unCode} />
            <Field label="Annex Group" value={r.annexGroupName} />
            <Field label="Montreal Protocol Controlled" value={r.isCtrlMontrealProtocol ? 'Yes' : 'No'} />
          </div>
        </Section>

        <Section icon={Wrench} title="Applications">
          {r.realApplications.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {r.realApplications.map((app) => (
                <li key={app} className="bg-[#FAFAF9] px-3 py-1.5 text-sm text-[#44403C]">{app}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#78716C]">No applications on record.</p>
          )}
        </Section>

        <Section icon={ImageIcon} title="Images">
          {r.hasIcon || r.images.length > 0 ? (
            <p className="text-sm text-[#78716C]">This refrigerant has {r.images.length} image(s) / icon in the WhatGas database.</p>
          ) : (
            <p className="text-sm text-[#78716C]">No images available.</p>
          )}
        </Section>
      </div>
    </div>
  );
}
