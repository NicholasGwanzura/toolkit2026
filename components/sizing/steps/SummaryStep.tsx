'use client';

import { useState } from 'react';
import { Download, ExternalLink, Sparkles } from 'lucide-react';
import type { SizingInputs } from '@/types/index';
import type { CoolingLoadResults } from '@/lib/sizing-calculations';
import type { EquipmentSelection, EquipmentSettings } from '@/lib/equipment-selection';
import { SIZING_RESOURCES } from '@/lib/toolkit-resources';
import EquipmentSelectionPanel from '../../EquipmentSelectionPanel';
import { GroupTitle, HelpNote, Notice, Panel } from '../fields';
import { LoadBreakdown } from '../LoadBreakdown';
import { ResultSummary } from '../ResultSummary';

export const SIZING_REFERENCE_NOTE =
  'These references inform methods and cross-checks; they do not certify this preliminary estimate. Confirm product-specific properties, site conditions, equipment ratings and applicable Zimbabwean requirements before design or procurement.';

interface Props {
  inputs: SizingInputs;
  results: CoolingLoadResults;
  valid: boolean;
  roomTempC: number;
  warnings: string[];
  jobLabel: string;
  siteText: string;
  equipment: EquipmentSelection | null;
  equipmentSettings: EquipmentSettings;
  onEquipmentSettings: (settings: EquipmentSettings) => void;
  aiAdvice: string;
  aiLoading: boolean;
  onAiReview: () => void;
  onDownload: () => Promise<void>;
}

const solid = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#1C1917] bg-[#1C1917] px-5 text-sm font-semibold text-white hover:bg-[#292524] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';
const outline = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-[#E5E0DB] bg-white px-5 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

/** Step 3: the answer first, then where it comes from, what to check and what to do with it. */
export function SummaryStep(props: Props) {
  const { inputs, results, valid, roomTempC, warnings, equipment, equipmentSettings } = props;
  const [pdfError, setPdfError] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);

  const download = () => {
    setPdfError('');
    setPdfBusy(true);
    props.onDownload()
      .catch(() => setPdfError('The PDF could not be produced on this device. Try again.'))
      .finally(() => setPdfBusy(false));
  };

  return (
    <div className="space-y-6">
      <ResultSummary
        variant="full"
        valid={valid}
        results={results}
        equipmentKw={equipment ? equipment.designCapacityKw : null}
        equipmentRuntimeH={equipmentSettings.runtimeHoursPerDay}
        siteText={props.siteText}
        title={props.jobLabel}
      />

      {warnings.length > 0 && (
        <Notice tone="warning" role="note">
          <p className="font-semibold">Check These Before You Rely On The Number</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
        </Notice>
      )}

      <LoadBreakdown inputs={inputs} results={results} roomTempC={roomTempC} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={download} disabled={!valid || pdfBusy} className={solid}>
          <Download className="h-4 w-4" aria-hidden="true" />
          {pdfBusy ? 'Preparing Report…' : 'Download PDF Report'}
        </button>
        <button type="button" onClick={props.onAiReview} disabled={props.aiLoading || !valid} className={outline}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {props.aiLoading ? 'Reviewing…' : 'Request AI Review'}
        </button>
      </div>
      {pdfError && <p role="alert" className="text-sm font-medium text-[#B91C1C]">{pdfError}</p>}

      {props.aiAdvice && (
        <Panel tone="muted" className="space-y-2">
          <GroupTitle>AI Review</GroupTitle>
          <div className="space-y-2 text-sm leading-6 text-[#292524]">
            {props.aiAdvice.split('\n').map((line, i) => line.trim() && <p key={i}>{line}</p>)}
          </div>
        </Panel>
      )}

      <Panel tone="muted" className="space-y-3">
        <GroupTitle hint="Indicative compressor, condenser, evaporator and line sizes for the design load. They do not replace manufacturer selection.">Equipment And Line Sizes</GroupTitle>
        <EquipmentSelectionPanel loadKw={results.totalKw} roomTempC={roomTempC} ambientTempC={inputs.ambientTemp} settings={equipmentSettings} onChange={props.onEquipmentSettings} sel={equipment} />
      </Panel>

      <details className="rounded-lg border border-[#E5E0DB] bg-white">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold">How The Total Is Calculated</summary>
        <div className="space-y-2 border-t border-[#E5E0DB] p-4 text-sm leading-6 text-[#57534E]">
          <p>Subtotal = transmission + product + infiltration + internal loads + daily-average defrost = {results.subtotalKw.toFixed(2)} kW.</p>
          <p>Total design load = subtotal + {results.designMarginPct.toFixed(1)}% margin ({results.designMarginKw.toFixed(2)} kW) = <strong className="text-[#1C1917]">{results.totalKw.toFixed(2)} kW</strong>.</p>
          {inputs.processingMode === 'FREEZING' && <p>Freezing time is not estimated. It needs product geometry and a heat-transfer coefficient for the real airflow.</p>}
          <HelpNote>This is an average load, not a peak capacity selection. Check input quality, load coincidence and design period with a refrigeration designer.</HelpNote>
        </div>
      </details>

      <details className="rounded-lg border border-[#E5E0DB] bg-white">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold">Calculation References</summary>
        <div className="space-y-3 border-t border-[#E5E0DB] p-4">
          <p className="text-sm leading-6 text-[#57534E]">{SIZING_REFERENCE_NOTE}</p>
          <ol className="space-y-3">
            {SIZING_RESOURCES.map((source, index) => (
              <li key={source.id} className="text-sm">
                <p className="font-semibold">{index + 1}. {source.name}</p>
                <p className="text-[#57534E]">{source.description}</p>
                {source.id === 'zim-si-49' && (
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-8 items-center gap-1 font-semibold text-[#B45309] underline">
                    View Source <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </li>
            ))}
          </ol>
        </div>
      </details>
    </div>
  );
}
