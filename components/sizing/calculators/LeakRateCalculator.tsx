'use client';

import { REFRIGERANT_REFERENCE } from '@/constants/refrigerants';
import { leakCo2eqTonnes } from '@/lib/refrigeration-field-calcs';
import { BigNumber, Field, GroupTitle, Panel, SelectField } from '../fields';

interface Inputs {
  leakRate: number;
  refrigerantCode: string;
}

interface Props {
  inputs: Inputs;
  onInputsChange: (next: Inputs) => void;
}

export function LeakRateCalculator({ inputs, onInputsChange }: Props) {
  const reference = REFRIGERANT_REFERENCE[inputs.refrigerantCode] ?? Object.values(REFRIGERANT_REFERENCE)[0];
  const co2eq = leakCo2eqTonnes(inputs.leakRate, reference.gwp);

  return (
    <div className="space-y-4">
      <Panel tone="dark">
        <p className="text-sm font-semibold text-white/70">CO2 Equivalent</p>
        <div className="mt-2"><BigNumber tone="dark" value={String(co2eq)} unit="tCO2-eq" /></div>
        <p className="mt-2 text-sm text-white/80">Based on {reference.gwp} GWP for {inputs.refrigerantCode}</p>
      </Panel>

      <Panel className="space-y-5">
        <GroupTitle hint="Translate annual refrigerant leakage into climate impact and explain it in field-ready terms.">Leak Rate and CO2-eq</GroupTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Leak Rate" unit="kg/year" min={0} value={inputs.leakRate} onChange={(v) => onInputsChange({ ...inputs, leakRate: v })} />
          <SelectField
            label="Refrigerant"
            value={inputs.refrigerantCode}
            onChange={(v) => onInputsChange({ ...inputs, refrigerantCode: v })}
            options={Object.keys(REFRIGERANT_REFERENCE).map((code) => ({ value: code, label: code }))}
          />
        </div>
      </Panel>

      <Panel tone="muted">
        <GroupTitle>Handling Precautions</GroupTitle>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-[#57534E]">
          {reference.handlingPrecautions.map((item) => (
            <li key={item} className="flex gap-2"><span aria-hidden="true">•</span><span>{item}</span></li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
