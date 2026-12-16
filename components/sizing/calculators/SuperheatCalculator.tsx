'use client';

import { PT_REFRIGERANTS, pressureRangeGauge, saturationTempC, type PtRefrigerant } from '@/lib/pt-data';
import { subcoolingK, subcoolingStatus, superheatK, superheatStatus, type RangeStatus } from '@/lib/refrigeration-field-calcs';
import type { SuperheatInputs } from '@/lib/sizing-session';
import { PSI_PER_BAR } from '@/lib/unit-conversion';
import { BigNumber, Field, GroupTitle, HelpNote, Notice, Panel, SelectField } from '../fields';

/** Pressures are kept in bar gauge (the NIST table's unit); the screen shows and takes psi gauge. */
const toPsi = (bar: number) => Math.round(bar * PSI_PER_BAR * 10) / 10;
const fromPsi = (psi: number) => psi / PSI_PER_BAR;

const STATUS_LABEL: Record<RangeStatus, string> = { low: 'Low', optimal: 'Optimal', high: 'High', check: 'Check Pressure' };

interface Props {
  refrigerant: PtRefrigerant;
  onRefrigerantChange: (code: PtRefrigerant) => void;
  inputs: SuperheatInputs;
  onInputsChange: (next: SuperheatInputs) => void;
}

export function SuperheatCalculator({ refrigerant, onRefrigerantChange, inputs, onInputsChange }: Props) {
  const range = pressureRangeGauge(refrigerant);
  const outOfRange = `Outside the ${refrigerant} table (${toPsi(range.min).toFixed(0)} to ${toPsi(range.max).toFixed(0)} psig)`;
  const satLow = saturationTempC(refrigerant, inputs.suctionPressure);
  const satHigh = saturationTempC(refrigerant, inputs.liquidPressure);
  const superheat = superheatK(inputs.suctionTemp, satLow);
  const subcooling = subcoolingK(inputs.liquidTemp, satHigh);
  const set = (patch: Partial<SuperheatInputs>) => onInputsChange({ ...inputs, ...patch });
  const fmt = (v: number | null) => (v === null ? '—' : v.toFixed(1));

  return (
    <div className="space-y-4">
      <Panel tone="dark">
        <p className="text-sm font-semibold text-white/70">Superheat</p>
        <div className="mt-2"><BigNumber tone="dark" value={fmt(superheat)} unit="K" /></div>
        <p className="mt-2 text-sm text-white/80">Status: {STATUS_LABEL[superheatStatus(superheat)]}</p>
      </Panel>
      <Panel>
        <p className="text-sm font-semibold text-[#57534E]">Subcooling</p>
        <div className="mt-2"><BigNumber value={fmt(subcooling)} unit="K" /></div>
        <p className="mt-2 text-sm text-[#57534E]">Status: {STATUS_LABEL[subcoolingStatus(subcooling)]}</p>
      </Panel>

      <Panel className="space-y-5">
        <GroupTitle hint="Enter gauge pressures as read on the manifold.">Superheat and Subcooling</GroupTitle>
        <HelpNote>
          Saturation data: NIST, assuming sea-level atmosphere (14.7 psi). At altitude a gauge reads higher for the same absolute pressure, about 2 psi higher at Harare, so subtract that before entering.
        </HelpNote>
        <SelectField
          label="Reference Refrigerant"
          value={refrigerant}
          onChange={(v) => onRefrigerantChange(v as PtRefrigerant)}
          options={PT_REFRIGERANTS.map((code) => ({ value: code, label: code }))}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Suction Pressure" unit="psig" value={toPsi(inputs.suctionPressure)} onChange={(v) => set({ suctionPressure: fromPsi(v) })} />
          <Field label="Suction Temp" unit="°C" value={inputs.suctionTemp} onChange={(v) => set({ suctionTemp: v })} />
          <Field label="Liquid Pressure" unit="psig" value={toPsi(inputs.liquidPressure)} onChange={(v) => set({ liquidPressure: fromPsi(v) })} />
          <Field label="Liquid Temp" unit="°C" value={inputs.liquidTemp} onChange={(v) => set({ liquidTemp: v })} />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Panel tone="muted">
          <p className="text-sm font-semibold text-[#57534E]">Evaporator Saturation Temp</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#1C1917]">{satLow === null ? '—' : `${satLow.toFixed(1)}°C`}</p>
          {satLow === null ? <div className="mt-2"><Notice tone="error" role="alert">{outOfRange}</Notice></div> : <p className="mt-2 text-sm text-[#78716C]">From suction pressure</p>}
        </Panel>
        <Panel tone="muted">
          <p className="text-sm font-semibold text-[#57534E]">Condensing Saturation Temp</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#1C1917]">{satHigh === null ? '—' : `${satHigh.toFixed(1)}°C`}</p>
          {satHigh === null ? <div className="mt-2"><Notice tone="error" role="alert">{outOfRange}</Notice></div> : <p className="mt-2 text-sm text-[#78716C]">From liquid pressure</p>}
        </Panel>
      </div>

      <Panel tone="muted">
        <GroupTitle>Field Guidance</GroupTitle>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-[#57534E]">
          <li>Optimal superheat target: 5°C to 12°C</li>
          <li>Optimal subcooling target: 3°C to 10°C</li>
          <li>Always confirm pressure readings against refrigerant safety class before adjustment.</li>
        </ul>
      </Panel>
    </div>
  );
}
