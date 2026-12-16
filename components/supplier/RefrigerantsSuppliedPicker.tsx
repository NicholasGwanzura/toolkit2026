'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { RefrigerantAutocomplete, refrigerantLabel } from '@/components/RefrigerantAutocomplete';
import { Checkbox, Input } from '@/components/ui/Field';
import { BADGE_SIZE, COMPACT_BUTTON, COMPACT_ICON } from '@/components/ui/compact';
import { GAS_FAMILY_ORDER, type CommonGas } from '@/lib/supplier-gases';

const FAMILY_LABEL: Record<CommonGas['family'], string> = {
  HCFC: 'HCFCs (Being Phased Out)',
  HFC: 'HFCs and HFC Blends',
  HFO: 'HFOs',
  Natural: 'Natural Refrigerants',
  Other: 'Other',
};

/**
 * Refrigerants a supplier stocks. The common gases are pre-pulled from the WhatGas registry and shown
 * ready to tick, with their type, use, GWP and safety group. Anything else is added from a WhatGas
 * search, or typed in when WhatGas does not list it.
 */
export function RefrigerantsSuppliedPicker({ value, onToggle, invalid }: { value: string[]; onToggle: (code: string) => void; invalid?: boolean }) {
  const [gases, setGases] = useState<CommonGas[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [other, setOther] = useState('');

  useEffect(() => {
    let live = true;
    fetch('/api/public/refrigerants/common')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body: { data: CommonGas[] }) => { if (live) setGases(body.data); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  const commonCodes = new Set((gases ?? []).map((g) => g.code));
  const others = value.filter((code) => !commonCodes.has(code));

  const addOther = () => {
    const code = other.trim();
    if (code && !value.some((v) => v.toLowerCase() === code.toLowerCase())) onToggle(code);
    setOther('');
  };

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <p className="text-sm font-semibold text-[#1C1917]">Common Refrigerants</p>
        <p className="text-[13px] leading-5 text-[#78716C]">Tick every refrigerant you supply. Details come from the Refrigerant Database.</p>
        {failed ? (
          <p className="text-[13px] text-[#78716C]">The common list could not be loaded. Use the search below instead.</p>
        ) : gases === null ? (
          <div role="status" aria-label="Loading refrigerants" className="h-24 animate-pulse bg-[#F5F5F4]" />
        ) : (
          GAS_FAMILY_ORDER.map((family) => {
            const group = gases.filter((g) => g.family === family);
            if (group.length === 0) return null;
            return (
              <fieldset key={family} className="space-y-2">
                <legend className="text-xs font-semibold text-[#57534E]">{FAMILY_LABEL[family]}</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.map((gas) => (
                    <Checkbox
                      key={gas.code}
                      checked={value.includes(gas.code)}
                      onChange={() => onToggle(gas.code)}
                      aria-invalid={invalid || undefined}
                      wrapperClassName={`border p-3 ${value.includes(gas.code) ? 'border-[#1C1917] bg-[#F7F4EF]' : 'border-[#E5E0DB] bg-white'}`}
                      label={
                        <span>
                          <span className="font-mono">{gas.code}</span>
                          {gas.name && <span className="font-normal text-[#57534E]"> {gas.name}</span>}
                        </span>
                      }
                      description={
                        <span className="block space-y-0.5">
                          {gas.uses.length > 0 && <span className="block">{gas.uses.join(', ')}</span>}
                          <span className="block font-mono text-xs">
                            {gas.gwp ? `GWP ${gas.gwp}` : 'GWP not listed'}
                            {gas.safetyGroup ? ` / Safety ${gas.safetyGroup}` : ''}
                          </span>
                        </span>
                      }
                    />
                  ))}
                </div>
              </fieldset>
            );
          })
        )}
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold text-[#1C1917]">Other Refrigerants You Supply</p>
        <RefrigerantAutocomplete
          value={null}
          onSelect={(r) => {
            if (!r) return;
            const label = refrigerantLabel(r);
            if (!value.includes(label)) onToggle(label);
          }}
          placeholder="Search the Refrigerant Database for another refrigerant…"
          apiPath="/api/public/refrigerants"
        />
        <div className="flex gap-2">
          <Input
            value={other}
            onChange={(e) => setOther(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOther(); } }}
            placeholder="Not listed? Type its name or code"
            aria-label="Refrigerant not listed in the database"
            maxLength={60}
          />
          <button type="button" onClick={addOther} disabled={!other.trim()} className={`${COMPACT_BUTTON} h-11 px-4`}>
            <Plus className={COMPACT_ICON} aria-hidden="true" /> Add
          </button>
        </div>
        {others.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Other refrigerants added">
            {others.map((code) => (
              <li key={code}>
                <button
                  type="button"
                  onClick={() => onToggle(code)}
                  aria-label={`Remove ${code}`}
                  className={`${BADGE_SIZE} gap-1.5 border-[#1C1917] bg-[#F7F4EF] font-mono text-[#1C1917] hover:bg-white`}
                >
                  {code} <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
