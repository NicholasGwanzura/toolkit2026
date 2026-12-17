// What choosing a job type or a processing mode sets on the sizing inputs.
import { floorUValue, panelUValue } from '@/lib/panel-insulation';
import { JobTypeDefaults, type JobType, type ProcessingMode, type SizingInputs } from '@/types/index';

/** Standard sizes for common Zimbabwean chest freezers and walk-in rooms, in metres. Every dimension stays editable. */
export interface StandardSize {
  id: string;
  label: string;
  note: string;
  length: number;
  width: number;
  height: number;
  /** Manufacturer-rated maximum product load, where known. */
  ratedMaxLoadKg?: number;
}

export const STANDARD_SIZES: StandardSize[] = [
  { id: 'C20', label: 'C20 Chest Freezer', note: 'Commercial chest deep freezer', length: 1.6, width: 0.75, height: 0.9 },
  { id: 'C30', label: 'C30 Chest Freezer', note: '1,000 litre, common in butcheries and retail', length: 2.2, width: 0.75, height: 1.05 },
  { id: 'C40', label: 'C40 Deep Freezer', note: '222 × 87 × 92 cm', length: 2.22, width: 0.87, height: 0.92, ratedMaxLoadKg: 200 },
  { id: 'C60', label: 'C60 Deep Freezer', note: 'Commercial deep freezer', length: 2.3, width: 1.0, height: 1.0 },
  { id: 'C90', label: 'C90 Deep Freezer', note: '2.2 × 0.8 × 1.0 m', length: 2.2, width: 0.8, height: 1.0, ratedMaxLoadKg: 300 },
  { id: 'ROOM_2_4', label: 'Cold Room 2.4 m', note: 'Standard cold room block', length: 2.4, width: 2.4, height: 2.4 },
];

/** C-series chest freezers have no lights, people or defrost heaters worth counting. */
export function isCSeries(jobType: JobType): boolean {
  return jobType === 'C40_FREEZER' || jobType === 'C60_FREEZER' || jobType === 'C90_FREEZER';
}

/** Whether Other Heat Sources count: the user's choice, or off for C-series and on for rooms. */
export function otherHeatIncluded(inputs: Pick<SizingInputs, 'jobType' | 'includeOtherHeat'>): boolean {
  return inputs.includeOtherHeat ?? !isCSeries(inputs.jobType);
}

/** Share of the permissible load taken as the average daily intake: a rule of thumb for storage freezers. */
export const AVERAGE_DAILY_SHARE = 0.1;

export interface BatchCapacity {
  permissibleKg: number;
  averageKg: number;
  /** 'rated' when the size has a manufacturer figure; 'estimated' when scaled from the C40 by volume. */
  source: 'rated' | 'estimated';
}

const C40 = { length: 2.22, width: 0.87, height: 0.92, maxKg: 200 };
const roundTo5 = (kg: number) => Math.max(5, Math.round(kg / 5) * 5);

/** How much product a C-series freezer can take, from its rated maximum or scaled from the C40's 200 kg by volume. */
export function batchCapacity(inputs: Pick<SizingInputs, 'jobType' | 'roomLength' | 'roomWidth' | 'roomHeight'>): BatchCapacity | null {
  if (!isCSeries(inputs.jobType)) return null;
  const volume = inputs.roomLength * inputs.roomWidth * inputs.roomHeight;
  if (!(volume > 0)) return null;
  const rated = matchingStandardSize(inputs)?.ratedMaxLoadKg;
  const permissibleKg = rated ?? roundTo5(C40.maxKg * volume / (C40.length * C40.width * C40.height));
  return { permissibleKg, averageKg: roundTo5(permissibleKg * AVERAGE_DAILY_SHARE), source: rated ? 'rated' : 'estimated' };
}

/** Which standard size each job type starts at. */
const JOB_TYPE_SIZE: Record<JobType, string> = {
  C40_FREEZER: 'C40',
  C60_FREEZER: 'C60',
  C90_FREEZER: 'C90',
  COLD_ROOM: 'ROOM_2_4',
  FREEZER_ROOM: 'ROOM_2_4',
};

export function applyStandardSize(inputs: SizingInputs, sizeId: string): SizingInputs {
  const size = STANDARD_SIZES.find((s) => s.id === sizeId);
  if (!size) return inputs;
  const next = { ...inputs, roomLength: size.length, roomWidth: size.width, roomHeight: size.height };
  // A C-series freezer's batch is locked to its permissible load.
  const capacity = batchCapacity(next);
  return capacity ? { ...next, productMass: capacity.permissibleKg } : next;
}

/** The standard size the current dimensions match, if any. */
export function matchingStandardSize(inputs: Pick<SizingInputs, 'roomLength' | 'roomWidth' | 'roomHeight'>): StandardSize | undefined {
  const same = (a: number, b: number) => Math.abs(a - b) < 0.001;
  return STANDARD_SIZES.find((s) => same(s.length, inputs.roomLength) && same(s.width, inputs.roomWidth) && same(s.height, inputs.roomHeight));
}

/** A cold room holds chilled product above freezing; every other job type is a freezer. Choosing a job type also sets its standard size. */
export function applyJobType(inputs: SizingInputs, jobType: JobType): SizingInputs {
  const { targetTemp, defaultLoadingTime } = JobTypeDefaults[jobType];
  const processingMode: ProcessingMode = targetTemp > 0 ? 'HOLDING' : 'FREEZING';
  return {
    ...applyStandardSize({ ...inputs, jobType }, JOB_TYPE_SIZE[jobType]),
    jobType,
    includeOtherHeat: !isCSeries(jobType),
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
