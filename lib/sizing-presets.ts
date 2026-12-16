// What choosing a job type or a processing mode sets on the sizing inputs.
import { floorUValue, panelUValue } from '@/lib/panel-insulation';
import { JobTypeDefaults, type JobType, type ProcessingMode, type SizingInputs } from '@/types/index';

/** A cold room holds chilled product above freezing; every other job type is a freezer. */
export function applyJobType(inputs: SizingInputs, jobType: JobType): SizingInputs {
  const { targetTemp, defaultLoadingTime } = JobTypeDefaults[jobType];
  const processingMode: ProcessingMode = targetTemp > 0 ? 'HOLDING' : 'FREEZING';
  return {
    ...inputs,
    jobType,
    processingMode,
    productTargetTempC: targetTemp,
    productTargetTempToC: undefined,
    ...(processingMode === 'HOLDING' ? { holdTargetTemp: targetTemp } : { freezeStorageTemp: targetTemp }),
    loadingTimeHours: defaultLoadingTime,
  };
}

export function applyProcessingMode(inputs: SizingInputs, mode: ProcessingMode): SizingInputs {
  const jobTarget = JobTypeDefaults[inputs.jobType].targetTemp;
  if (mode === 'BLASTING') {
    return { ...inputs, processingMode: mode, blastAirTemp: -35, productTargetTempC: -18, productTargetTempToC: undefined, loadingTimeHours: 4 };
  }
  if (mode === 'FREEZING') {
    const temp = jobTarget <= 0 ? jobTarget : -18;
    return { ...inputs, processingMode: mode, freezeStorageTemp: temp, productTargetTempC: temp, productTargetTempToC: undefined, loadingTimeHours: 12 };
  }
  return { ...inputs, processingMode: mode, holdTargetTemp: jobTarget, productTargetTempC: jobTarget, productTargetTempToC: undefined, loadingTimeHours: 24 };
}

/** Changes the panel type or thicknesses and recomputes the U-values that follow from them. */
export function applyPanels(
  inputs: SizingInputs,
  patch: Partial<Pick<SizingInputs, 'insulationType' | 'wallPanelMm' | 'ceilingPanelMm' | 'floorInsulationMm'>>,
): SizingInputs {
  const next = { ...inputs, ...patch };
  return {
    ...next,
    wallUValue: panelUValue(next.insulationType, next.wallPanelMm),
    ceilingUValue: panelUValue(next.insulationType, next.ceilingPanelMm),
    floorUValue: floorUValue(next.insulationType, next.floorInsulationMm),
  };
}
