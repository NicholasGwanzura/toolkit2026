'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { JobTypeLabels, type SizingInputs } from '@/types/index';
import { useAuth } from '@/lib/auth';
import { INSULATION_TYPES } from '@/lib/panel-insulation';
import { computeSelection, defaultEquipmentSettings, type EquipmentSettings } from '@/lib/equipment-selection';
import type { PtRefrigerant } from '@/lib/pt-data';
import { SIZING_RESOURCES } from '@/lib/toolkit-resources';
import { DEFAULT_SIZING_INPUTS } from '@/lib/sizing-defaults';
import { computeSizingResults, roomTempOf } from '@/lib/sizing-results';
import { validateSizingInputs } from '@/lib/sizing-validation';
import type { ConverterType } from '@/lib/unit-conversion';
import { siteLabel, type SiteConditions } from '@/lib/zimbabwe-climate';
import type { SizingCalculator, SizingDraft, SizingSession, SiteSelection, SuperheatInputs } from '@/lib/sizing-session';
import { downloadSizingReport } from '@/lib/sizing-report-pdf';
import { CALCULATOR_LABELS, CALCULATOR_TABS, WIZARD_STEPS } from './sizing/constants';
import { Notice } from './sizing/fields';
import { ResultSummary } from './sizing/ResultSummary';
import { SessionBar } from './sizing/SessionBar';
import { useSizingSessions } from './sizing/useSizingSessions';
import { JobStep } from './sizing/steps/JobStep';
import { ConditionsStep } from './sizing/steps/ConditionsStep';
import { SIZING_REFERENCE_NOTE, SummaryStep } from './sizing/steps/SummaryStep';
import { SuperheatCalculator } from './sizing/calculators/SuperheatCalculator';
import { PtChart } from './sizing/calculators/PtChart';
import { LeakRateCalculator } from './sizing/calculators/LeakRateCalculator';
import { UnitConverter } from './sizing/calculators/UnitConverter';

const DEFAULT_SUPERHEAT: SuperheatInputs = { suctionPressure: 2.4, suctionTemp: -2, liquidTemp: 35, liquidPressure: 12.7 };
const DEFAULT_SITE: SiteSelection = { townId: null, level: 'high' };

const SizingTool: React.FC = () => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [inputs, setInputs] = useState<SizingInputs>(DEFAULT_SIZING_INPUTS);
  const [site, setSite] = useState<SiteSelection>(DEFAULT_SITE);
  const [attempted, setAttempted] = useState(false);
  const [activeCalculator, setActiveCalculator] = useState<SizingCalculator>('wizard');
  const [selectedRefrigerant, setSelectedRefrigerant] = useState<PtRefrigerant>('R-290');
  const [superheatInputs, setSuperheatInputs] = useState<SuperheatInputs>(DEFAULT_SUPERHEAT);
  const [leakInputs, setLeakInputs] = useState({ leakRate: 12, refrigerantCode: 'R-32' });
  const [converter, setConverter] = useState<{ type: ConverterType; value: number; from: string; to: string }>({ type: 'temperature', value: 25, from: 'C', to: 'F' });
  const [ai, setAi] = useState<{ forInputs: SizingInputs | null; text: string }>({ forInputs: null, text: '' });
  // The review belongs to the inputs it was written for; any edit hides it.
  const aiAdvice = ai.forInputs === inputs ? ai.text : '';
  const setAiAdvice = (text: string, forInputs: SizingInputs | null = inputs) => setAi({ forInputs, text });
  const [aiLoading, setAiLoading] = useState(false);
  const issuesRef = useRef<HTMLDivElement>(null);
  const stepTopRef = useRef<HTMLDivElement>(null);

  const roomTempC = roomTempOf(inputs);
  const validation = useMemo(() => validateSizingInputs(inputs), [inputs]);
  const results = useMemo(() => computeSizingResults(inputs, validation.valid), [inputs, validation.valid]);

  const [equipmentSettings, setEquipmentSettings] = useState<EquipmentSettings>(() => defaultEquipmentSettings(roomTempC));
  const equipment = useMemo(
    () => computeSelection(equipmentSettings, results.totalKw, roomTempC, inputs.ambientTemp),
    [equipmentSettings, results.totalKw, roomTempC, inputs.ambientTemp],
  );

  const current: SiteConditions = { ambientTemp: inputs.ambientTemp, ambientRH: inputs.ambientRH, sitePressureKpa: inputs.sitePressureKpa };
  const site$ = siteLabel(site.townId, site.level, current);
  const jobLabel = JobTypeLabels[inputs.jobType] || 'Cold Room';

  const update = (patch: Partial<SizingInputs>) => setInputs((prev) => ({ ...prev, ...patch }));

  const goToStep = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => stepTopRef.current?.scrollIntoView({ block: 'start' }));
  };

  const reset = () => {
    setInputs(DEFAULT_SIZING_INPUTS);
    setSite(DEFAULT_SITE);
    setEquipmentSettings(defaultEquipmentSettings(roomTempOf(DEFAULT_SIZING_INPUTS)));
    setAttempted(false);
    setAiAdvice('', null);
    setStep(1);
  };

  const snapshot = {
    step,
    calculator: activeCalculator,
    inputs,
    superheatInputs,
    leakInputs,
    converter,
    refrigerant: selectedRefrigerant,
    loadKw: results.totalKw,
    site,
  };

  const sessionStore = useSizingSessions({
    storeId: user?.id ?? null,
    snapshot,
    user,
    onRestore: (saved: SizingSession | SizingDraft) => {
      setStep(saved.step);
      setActiveCalculator(saved.calculator);
      setInputs({ ...DEFAULT_SIZING_INPUTS, ...saved.inputs, step: saved.step });
      setSite(saved.site ?? DEFAULT_SITE);
      setSuperheatInputs(saved.superheatInputs);
      setLeakInputs({ leakRate: saved.leakInputs.leakRate, refrigerantCode: saved.leakInputs.refrigerantCode });
      setConverter({ type: saved.converter.type as ConverterType, value: saved.converter.value, from: saved.converter.from, to: saved.converter.to });
      setSelectedRefrigerant(saved.refrigerant as PtRefrigerant);
    },
  });

  const handleAiConsult = async () => {
    if (!validation.valid) return;
    setAiLoading(true);
    const prompt = `Review this commercial refrigeration sizing design for a ${jobLabel}:
    Room: ${inputs.roomWidth}x${inputs.roomLength}x${inputs.roomHeight}m
    Envelope: ${INSULATION_TYPES[inputs.insulationType].label}, walls ${inputs.wallPanelMm} mm, ceiling ${inputs.ceilingPanelMm} mm, floor insulation ${inputs.floorInsulationMm} mm (estimated U-values ${inputs.wallUValue.toFixed(3)} / ${inputs.ceilingUValue.toFixed(3)} / ${inputs.floorUValue.toFixed(3)} W/m²·K).
    Product: ${inputs.productMass}kg, ${inputs.productTemp}C entering to ${inputs.productTargetTempC}C, estimated product energy ${results.productEnergyKjKg.toFixed(1)} kJ/kg.
    Ambient: ${inputs.ambientTemp}C / ${inputs.ambientRH}% RH (${site$.text}); room: ${roomTempC}C / ${inputs.holdRH}% RH; infiltration airflow ${inputs.infiltrationAirflowM3h} m3/h.
    Calculated preliminary average load: ${results.totalKw.toFixed(2)}kW (subtotal ${results.subtotalKw.toFixed(2)} kW plus explicit ${inputs.designMarginPct}% design margin).
    Do not select or verify compressor, evaporator, expansion device, or line sizes from this information (the app shows separate indicative sizes). Identify missing design inputs and explain that manufacturer selection at specified evaporating/condensing conditions is required.
    Please provide:
    1. Check the arithmetic and assumptions in this preliminary load breakdown.
    2. List missing data and uncertainty that could materially change the result.
    3. Provide a short engineer's verification checklist. Do not invent equipment selections or certify code compliance.`;

    try {
      const res = await fetch('/api/sizing-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      setAiAdvice(res.ok ? (data.advice ?? '') : (data.error ?? 'Technical assistant unavailable.'));
    } catch {
      setAiAdvice('Technical assistant unavailable. Please check your network connection.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownload = () => downloadSizingReport({
    technicianName: user?.name || 'Technician',
    inputs,
    roomTempC,
    results,
    warnings: validation.warnings,
    siteText: site$.text,
    equipment,
    equipmentSettings,
    aiAdvice,
    sources: SIZING_RESOURCES,
    referenceNote: SIZING_REFERENCE_NOTE,
    jobLabel,
  });

  const continueClicked = () => {
    if (!validation.valid) {
      setAttempted(true);
      issuesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      issuesRef.current?.focus();
      return;
    }
    goToStep(Math.min(3, step + 1));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24 text-[#1C1917] lg:pb-0">
      <nav aria-label="Calculators" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {CALCULATOR_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeCalculator === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setActiveCalculator(tab.id)}
              className={`inline-flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-md border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 ${
                active ? 'border-[#1C1917] bg-[#1C1917] text-white' : 'border-[#E5E0DB] bg-white text-[#1C1917] hover:bg-[#FAFAF9]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <SessionBar
        signedIn={Boolean(user?.id)}
        sessions={sessionStore.sessions}
        draft={sessionStore.draft}
        notice={sessionStore.notice}
        onDismissNotice={sessionStore.dismissNotice}
        suggestedLabel={`${jobLabel} · ${inputs.roomWidth}×${inputs.roomLength}m`}
        summary={{
          jobType: jobLabel,
          calculatorLabel: `${CALCULATOR_LABELS[activeCalculator]}${activeCalculator === 'wizard' ? ` (step ${step})` : ''}`,
          room: `${inputs.roomWidth} × ${inputs.roomLength} × ${inputs.roomHeight} m`,
          loadKw: results.totalKw,
          openIssues: validation.issues.length,
        }}
        onSave={sessionStore.save}
        onResume={sessionStore.resume}
        onRemove={sessionStore.remove}
        onDiscardDraft={sessionStore.discardDraft}
        onReset={reset}
      />

      <div role="note" className="flex gap-3 rounded-lg border border-[#B45309]/40 bg-[#FFFBEB] p-3 text-sm leading-6 text-[#78350F]">
        <Info className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
        <p><strong>Preliminary estimate only.</strong> Results depend on panel type, airflow, humidity and product data. Equipment and pipe sizes are indicative and do not replace manufacturer selection, a site survey or a qualified engineer.</p>
      </div>

      {activeCalculator === 'wizard' && (
        <>
          <div ref={stepTopRef} className="scroll-mt-20" />
          <ol className="grid grid-cols-3 gap-2" aria-label="Steps">
            {WIZARD_STEPS.map((s) => {
              const reachable = s.num <= step || validation.valid;
              const active = step === s.num;
              return (
                <li key={s.num}>
                  <button
                    type="button"
                    disabled={!reachable}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => goToStep(s.num)}
                    className={`flex min-h-14 w-full flex-col items-start rounded-md border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                      active ? 'border-[#1C1917] bg-white' : 'border-[#E5E0DB] bg-[#FAFAF9]'
                    }`}
                  >
                    <span className={`text-xs font-semibold ${s.num < step ? 'text-[#5A7D5A]' : 'text-[#78716C]'}`}>Step {s.num}{s.num < step ? ' · Done' : ''}</span>
                    <span className="text-sm font-semibold leading-tight">{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          {(attempted || step === 3) && validation.issues.length > 0 && (
            <div ref={issuesRef} tabIndex={-1}>
              <Notice tone="error" role="alert">
                <p className="font-semibold">Correct These Inputs To See The Estimate</p>
                <ul className="mt-1 list-disc pl-5">{validation.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
              </Notice>
            </div>
          )}
          {!(attempted || step === 3) && validation.issues.length > 0 && <div ref={issuesRef} tabIndex={-1} />}

          {step < 3 && (
            <div className="sticky top-14 z-20 lg:hidden">
              <ResultSummary variant="compact" valid={validation.valid} results={results} equipmentKw={equipment?.designCapacityKw ?? null} siteText={site$.text} title={jobLabel} />
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
            <div className="min-w-0 space-y-6">
              <div className="rounded-lg border border-[#E5E0DB] bg-white p-4 sm:p-6">
                {step === 1 && <JobStep inputs={inputs} setInputs={setInputs} errors={validation.fieldErrors} />}
                {step === 2 && (
                  <ConditionsStep
                    inputs={inputs}
                    update={update}
                    errors={validation.fieldErrors}
                    roomTempC={roomTempC}
                    site={site}
                    onPickSite={(next, conditions) => { setSite(next); update(conditions); }}
                  />
                )}
                {step === 3 && (
                  <SummaryStep
                    inputs={inputs}
                    results={results}
                    valid={validation.valid}
                    roomTempC={roomTempC}
                    warnings={validation.warnings}
                    jobLabel={jobLabel}
                    siteText={site$.text}
                    equipment={equipment}
                    equipmentSettings={equipmentSettings}
                    onEquipmentSettings={setEquipmentSettings}
                    aiAdvice={aiAdvice}
                    aiLoading={aiLoading}
                    onAiReview={handleAiConsult}
                    onDownload={handleDownload}
                  />
                )}

                <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#E5E0DB] pt-5">
                  <button
                    type="button"
                    onClick={() => goToStep(Math.max(1, step - 1))}
                    className={`inline-flex min-h-12 items-center gap-2 rounded-md border border-[#E5E0DB] bg-white px-5 text-sm font-semibold hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 ${step === 1 ? 'invisible' : ''}`}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </button>
                  {step < 3 && (
                    <button
                      type="button"
                      onClick={continueClicked}
                      className="inline-flex min-h-12 items-center gap-2 rounded-md border border-[#1C1917] bg-[#1C1917] px-6 text-sm font-semibold text-white hover:bg-[#292524] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2"
                    >
                      {step === 1 ? 'Next: Site And Product' : 'See The Result'}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {step < 3 && (
              <aside className="hidden lg:block">
                <div className="sticky top-20 space-y-3">
                  <ResultSummary variant="full" valid={validation.valid} results={results} equipmentKw={equipment?.designCapacityKw ?? null} equipmentRuntimeH={equipmentSettings.runtimeHoursPerDay} siteText={site$.text} title={jobLabel} />
                </div>
              </aside>
            )}
          </div>
        </>
      )}

      {activeCalculator === 'superheat' && (
        <SuperheatCalculator refrigerant={selectedRefrigerant} onRefrigerantChange={setSelectedRefrigerant} inputs={superheatInputs} onInputsChange={setSuperheatInputs} />
      )}
      {activeCalculator === 'pt-chart' && <PtChart refrigerant={selectedRefrigerant} onRefrigerantChange={setSelectedRefrigerant} />}
      {activeCalculator === 'leak-rate' && <LeakRateCalculator inputs={leakInputs} onInputsChange={setLeakInputs} />}
      {activeCalculator === 'converter' && <UnitConverter {...converter} onChange={setConverter} />}
    </div>
  );
};

export default SizingTool;
