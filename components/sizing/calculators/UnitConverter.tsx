'use client';

import { CONVERTER_OPTIONS, convertValue, type ConverterType } from '@/lib/unit-conversion';
import { BigNumber, Field, GroupTitle, Panel, SelectField } from '../fields';

interface ConverterState {
  type: ConverterType;
  value: number;
  from: string;
  to: string;
}

interface Props extends ConverterState {
  onChange: (next: ConverterState) => void;
}

function formatResult(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs === 0) return '0.00';
  if (abs >= 100) return n.toFixed(2);
  if (abs >= 1) return n.toFixed(3);
  if (abs >= 0.01) return n.toFixed(4);
  return n.toPrecision(4);
}

export function UnitConverter({ type, value, from, to, onChange }: Props) {
  const units = CONVERTER_OPTIONS[type].units;
  const unitOptions = units.map((u) => ({ value: u, label: u }));
  const result = convertValue(value, type, from, to);
  const shown = formatResult(result);

  const changeType = (next: ConverterType) => {
    const [first, second] = CONVERTER_OPTIONS[next].units;
    onChange({ type: next, value, from: first, to: second ?? first });
  };

  return (
    <div className="space-y-4">
      <Panel tone="dark">
        <p className="text-sm font-semibold text-white/70">Converted Result</p>
        <div className="mt-2"><BigNumber tone="dark" value={shown} unit={to} /></div>
        <p className="mt-2 text-sm text-white/80">{value} {from} = {shown} {to}</p>
      </Panel>

      <Panel className="space-y-5">
        <GroupTitle hint="Convert temperature, pressure, mass, airflow, and power values for field calculations.">Unit Converter</GroupTitle>
        <SelectField
          label="Category"
          value={type}
          onChange={(v) => changeType(v as ConverterType)}
          options={(Object.keys(CONVERTER_OPTIONS) as ConverterType[]).map((t) => ({ value: t, label: CONVERTER_OPTIONS[t].label }))}
        />
        <Field label="Value" value={value} onChange={(v) => onChange({ type, value: v, from, to })} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="From" value={from} onChange={(v) => onChange({ type, value, from: v, to })} options={unitOptions} />
          <SelectField label="To" value={to} onChange={(v) => onChange({ type, value, from, to: v })} options={unitOptions} />
        </div>
      </Panel>
    </div>
  );
}
