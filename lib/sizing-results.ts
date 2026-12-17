// Turns the wizard's inputs into the numbers the screen, the saved case and the PDF report show.
import type { SizingInputs } from '@/types/index';
import { calculateCoolingLoads, type CoolingLoadInputs, type CoolingLoadResults } from '@/lib/sizing-calculations';
import { batchCapacity, otherHeatIncluded } from '@/lib/sizing-presets';

export { kwToBtuh, kwToTr } from '@/lib/unit-conversion';

/** The air temperature the room is held at, which depends on the processing mode. */
export function roomTempOf(inputs: SizingInputs): number {
  return inputs.processingMode === 'HOLDING'
    ? inputs.holdTargetTemp
    : inputs.processingMode === 'BLASTING'
      ? inputs.blastAirTemp
      : inputs.freezeStorageTemp;
}

export interface ProductTargetRange {
  /** Warmer end. */
  warm: number;
  /** Colder end. */
  cold: number;
  /** The value the load is calculated at. */
  mid: number;
  isRange: boolean;
}

/** The final product temperature as a range; a single value when the other end is unset or the same. */
export function productTargetRangeOf(inputs: Pick<SizingInputs, 'productTargetTempC' | 'productTargetTempToC'>): ProductTargetRange {
  const a = inputs.productTargetTempC;
  const b = inputs.productTargetTempToC ?? a;
  const warm = Math.max(a, b);
  const cold = Math.min(a, b);
  return { warm, cold, mid: (warm + cold) / 2, isRange: warm !== cold };
}

/** The hours over which the product batch is pulled down: the blast cycle, or the loading period. */
export function productLoadHoursOf(inputs: SizingInputs): number {
  return inputs.processingMode === 'BLASTING' ? inputs.blastCycleDurationMinutes / 60 : inputs.loadingTimeHours;
}

export function toCoolingLoadInputs(inputs: SizingInputs): CoolingLoadInputs {
  return {
    roomWidth: inputs.roomWidth,
    roomLength: inputs.roomLength,
    roomHeight: inputs.roomHeight,
    wallUValue: inputs.wallUValue,
    ceilingUValue: inputs.ceilingUValue,
    floorUValue: inputs.floorUValue,
    ambientTemp: inputs.ambientTemp,
    // The ceiling sees the outdoor air temperature; the stored ceilingBoundaryTempC is no longer asked for.
    ceilingBoundaryTempC: inputs.ambientTemp,
    // The floor is left out of the load: its boundary is set to the room temperature, so it adds nothing.
    floorBoundaryTempC: roomTempOf(inputs),
    roomTempC: roomTempOf(inputs),
    ambientRH: inputs.ambientRH,
    roomRH: inputs.holdRH,
    sitePressureKpa: inputs.sitePressureKpa,
    // Door and air-leakage load is not part of this tool; any stored airflow is ignored.
    infiltrationAirflowM3h: 0,
    // C-series freezers are sized for their full permissible load.
    productMass: batchCapacity(inputs)?.permissibleKg ?? inputs.productMass,
    productTemp: inputs.productTemp,
    // A range is calculated at its midpoint.
    productTargetTempC: productTargetRangeOf(inputs).mid,
    productCp: inputs.productCp,
    productCpFrozen: inputs.productCpFrozen,
    productFreezingPointC: inputs.productFreezingPointC,
    productWaterFraction: inputs.productWaterFraction,
    productLoadHours: productLoadHoursOf(inputs),
    // Other Heat Sources are optional, and left out for C-series freezers unless turned on.
    internalLoadKw: otherHeatIncluded(inputs) ? inputs.internalLoadKw : 0,
    defrostHeaterPowerKw: otherHeatIncluded(inputs) ? inputs.defrostHeaterPowerKw : 0,
    defrostDurationMin: inputs.holdDefrostDurationMin,
    defrostCyclesPerDay: inputs.holdDefrostCyclesPerDay,
    designMarginPct: inputs.designMarginPct,
  };
}

export const EMPTY_RESULTS: CoolingLoadResults = {
  wallAreaM2: 0, floorAreaM2: 0,
  wallTransmissionKw: 0, ceilingTransmissionKw: 0, floorTransmissionKw: 0, transmissionKw: 0,
  productSensibleAboveFreezeKw: 0, productLatentKw: 0, productSensibleBelowFreezeKw: 0, productKw: 0,
  infiltrationKw: 0, outdoorAirEnthalpyKjKg: 0, roomAirEnthalpyKjKg: 0, dryAirMassFlowKgS: 0,
  internalKw: 0, defrostKw: 0, subtotalKw: 0, designMarginKw: 0, designMarginPct: 0, totalKw: 0,
  productEnergyKjKg: 0, productLoadHours: 0,
};

/** The load for the wizard's inputs, or all zeros when the inputs cannot be calculated. */
export function computeSizingResults(inputs: SizingInputs, inputsValid: boolean): CoolingLoadResults {
  return inputsValid ? calculateCoolingLoads(toCoolingLoadInputs(inputs)) : EMPTY_RESULTS;
}

export interface BreakdownItem {
  id: 'transmission' | 'product' | 'internal' | 'defrost' | 'margin';
  label: string;
  kw: number;
  /** Share of the total design load, 0 to 100. */
  sharePct: number;
}

/** The load split into the parts a technician can act on. Shares add up to 100% of the design total. */
export function loadBreakdown(results: CoolingLoadResults): BreakdownItem[] {
  const parts: Array<[BreakdownItem['id'], string, number]> = [
    ['transmission', 'Transmission (Walls, Ceiling)', results.transmissionKw],
    ['product', 'Product Cooling', results.productKw],
    ['internal', 'Internal (Lights, People, Equipment)', results.internalKw],
    ['defrost', 'Defrost Heaters', results.defrostKw],
    ['margin', 'Design Margin', results.designMarginKw],
  ];
  return parts.map(([id, label, kw]) => ({ id, label, kw, sharePct: results.totalKw > 0 ? (kw / results.totalKw) * 100 : 0 }));
}
