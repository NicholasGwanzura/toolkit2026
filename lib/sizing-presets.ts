// What choosing a job type or a processing mode sets on the sizing inputs.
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
    ...(processingMode === 'HOLDING' ? { holdTargetTemp: targetTemp } : { freezeStorageTemp: targetTemp }),
    loadingTimeHours: defaultLoadingTime,
  };
}

export function applyProcessingMode(inputs: SizingInputs, mode: ProcessingMode): SizingInputs {
  const jobTarget = JobTypeDefaults[inputs.jobType].targetTemp;
  if (mode === 'BLASTING') {
    return { ...inputs, processingMode: mode, blastAirTemp: -35, productTargetTempC: -18, loadingTimeHours: 4 };
  }
  if (mode === 'FREEZING') {
    const temp = jobTarget <= 0 ? jobTarget : -18;
    return { ...inputs, processingMode: mode, freezeStorageTemp: temp, productTargetTempC: temp, loadingTimeHours: 12 };
  }
  return { ...inputs, processingMode: mode, holdTargetTemp: jobTarget, productTargetTempC: jobTarget, loadingTimeHours: 24 };
}
