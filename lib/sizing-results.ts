// Turns the wizard's inputs into the numbers the screen, the saved case and the PDF report show.
import type { SizingInputs } from '@/types/index';
import { calculateCoolingLoads, type CoolingLoadInputs, type CoolingLoadResults } from '@/lib/sizing-calculations';

export { kwToBtuh, kwToTr } from '@/lib/unit-conversion';

/** The air temperature the room is held at, which depends on the processing mode. */
export function roomTempOf(inputs: SizingInputs): number {
  return inputs.processingMode === 'HOLDING'
    ? inputs.holdTargetTemp
    : inputs.processingMode === 'BLASTING'
      ? inputs.blastAirTemp
      : inputs.freezeStorageTemp;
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
    ceilingBoundaryTempC: inputs.ceilingBoundaryTempC,
    floorBoundaryTempC: inputs.floorBoundaryTempC,
    roomTempC: roomTempOf(inputs),
    ambientRH: inputs.ambientRH,
    roomRH: inputs.holdRH,
    sitePressureKpa: inputs.sitePressureKpa,
    infiltrationAirflowM3h: inputs.infiltrationAirflowM3h,
    productMass: inputs.productMass,
    productTemp: inputs.productTemp,
    productTargetTempC: inputs.productTargetTempC,
    productCp: inputs.productCp,
    productCpFrozen: inputs.productCpFrozen,
    productFreezingPointC: inputs.productFreezingPointC,
    productWaterFraction: inputs.productWaterFraction,
    productLoadHours: productLoadHoursOf(inputs),
    internalLoadKw: inputs.internalLoadKw,
    defrostHeaterPowerKw: inputs.defrostHeaterPowerKw,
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
  id: 'transmission' | 'product' | 'infiltration' | 'internal' | 'defrost' | 'margin';
  label: string;
  kw: number;
  /** Share of the total design load, 0 to 100. */
  sharePct: number;
}

/** The load split into the parts a technician can act on. Shares add up to 100% of the design total. */
export function loadBreakdown(results: CoolingLoadResults): BreakdownItem[] {
  const parts: Array<[BreakdownItem['id'], string, number]> = [
    ['transmission', 'Transmission (Walls, Ceiling, Floor)', results.transmissionKw],
    ['product', 'Product Cooling', results.productKw],
    ['infiltration', 'Infiltration (Door and Air Leakage)', results.infiltrationKw],
    ['internal', 'Internal (Lights, People, Equipment)', results.internalKw],
    ['defrost', 'Defrost Heaters', results.defrostKw],
    ['margin', 'Design Margin', results.designMarginKw],
  ];
  return parts.map(([id, label, kw]) => ({ id, label, kw, sharePct: results.totalKw > 0 ? (kw / results.totalKw) * 100 : 0 }));
}
