// Limits and checks for the cooling load wizard. Errors block the estimate; warnings only flag a suspect input.
import type { SizingInputs } from '@/types/index';
import { roomTempOf } from '@/lib/sizing-results';

export type LimitedField =
  | 'roomWidth' | 'roomLength' | 'roomHeight'
  | 'wallPanelMm' | 'ceilingPanelMm' | 'floorInsulationMm'
  | 'ceilingBoundaryTempC' | 'floorBoundaryTempC'
  | 'ambientTemp' | 'ambientRH' | 'roomTempC' | 'holdRH' | 'sitePressureKpa'
  | 'productTemp' | 'productTargetTempC' | 'productMass' | 'loadingTimeHours' | 'blastCycleDurationMinutes'
  | 'productCp' | 'productCpFrozen' | 'productFreezingPointC' | 'productWaterFraction'
  | 'infiltrationAirflowM3h' | 'internalLoadKw' | 'defrostHeaterPowerKw'
  | 'holdDefrostCyclesPerDay' | 'holdDefrostDurationMin' | 'designMarginPct';

export interface FieldLimit { label: string; unit: string; min: number; max: number }

export const SIZING_LIMITS: Record<LimitedField, FieldLimit> = {
  roomWidth: { label: 'Room width', unit: 'm', min: 0.5, max: 100 },
  roomLength: { label: 'Room length', unit: 'm', min: 0.5, max: 100 },
  roomHeight: { label: 'Room height', unit: 'm', min: 0.5, max: 15 },
  wallPanelMm: { label: 'Wall panel thickness', unit: 'mm', min: 25, max: 300 },
  ceilingPanelMm: { label: 'Ceiling panel thickness', unit: 'mm', min: 25, max: 300 },
  floorInsulationMm: { label: 'Floor insulation thickness', unit: 'mm', min: 0, max: 400 },
  ceilingBoundaryTempC: { label: 'Temperature above the ceiling', unit: '°C', min: -40, max: 70 },
  floorBoundaryTempC: { label: 'Ground temperature', unit: '°C', min: -20, max: 45 },
  ambientTemp: { label: 'Outdoor air temperature', unit: '°C', min: -20, max: 55 },
  ambientRH: { label: 'Outdoor humidity', unit: '%', min: 0, max: 100 },
  roomTempC: { label: 'Room air temperature', unit: '°C', min: -120, max: 25 },
  holdRH: { label: 'Room humidity', unit: '%', min: 0, max: 100 },
  sitePressureKpa: { label: 'Site pressure', unit: 'kPa', min: 60, max: 110 },
  productTemp: { label: 'Entering product temperature', unit: '°C', min: -60, max: 120 },
  productTargetTempC: { label: 'Final product temperature', unit: '°C', min: -120, max: 40 },
  productMass: { label: 'Batch mass', unit: 'kg', min: 0, max: 1_000_000 },
  loadingTimeHours: { label: 'Pull-down time', unit: 'h', min: 0.1, max: 168 },
  blastCycleDurationMinutes: { label: 'Blast cycle duration', unit: 'min', min: 5, max: 1440 },
  productCp: { label: 'Specific heat above freezing', unit: 'kJ/kg·K', min: 0.5, max: 4.3 },
  productCpFrozen: { label: 'Specific heat below freezing', unit: 'kJ/kg·K', min: 0.5, max: 3.5 },
  productFreezingPointC: { label: 'Product freezing point', unit: '°C', min: -30, max: 5 },
  productWaterFraction: { label: 'Water fraction', unit: '', min: 0, max: 1 },
  infiltrationAirflowM3h: { label: 'Infiltration airflow', unit: 'm³/h', min: 0, max: 100_000 },
  internalLoadKw: { label: 'Internal load', unit: 'kW', min: 0, max: 500 },
  defrostHeaterPowerKw: { label: 'Defrost heater power', unit: 'kW', min: 0, max: 500 },
  holdDefrostCyclesPerDay: { label: 'Defrost cycles per day', unit: '', min: 0, max: 24 },
  holdDefrostDurationMin: { label: 'Defrost duration', unit: 'min', min: 0, max: 120 },
  designMarginPct: { label: 'Design margin', unit: '%', min: 0, max: 100 },
};

export interface SizingValidation {
  /** Blocking problems, one sentence each. */
  issues: string[];
  /** The same problems keyed by field, for inline messages. */
  fieldErrors: Partial<Record<LimitedField | 'derived', string>>;
  /** Suspect but calculable inputs. */
  warnings: string[];
  valid: boolean;
}

const fmt = (n: number) => String(n);

/** The value a field is checked against; productLoadHours and the room temperature depend on the mode. */
function valueOf(inputs: SizingInputs, field: LimitedField): number {
  if (field === 'roomTempC') return roomTempOf(inputs);
  return inputs[field];
}

/** Which limited fields apply to the current processing mode. */
function activeFields(inputs: SizingInputs): LimitedField[] {
  const blasting = inputs.processingMode === 'BLASTING';
  return (Object.keys(SIZING_LIMITS) as LimitedField[]).filter((field) =>
    field === 'blastCycleDurationMinutes' ? blasting : field === 'loadingTimeHours' ? !blasting : true);
}

export function validateSizingInputs(inputs: SizingInputs): SizingValidation {
  const fieldErrors: SizingValidation['fieldErrors'] = {};
  const issues: string[] = [];
  const fail = (key: LimitedField | 'derived', message: string) => {
    if (!fieldErrors[key]) fieldErrors[key] = message;
    issues.push(message);
  };

  if (Object.values(inputs).some((value) => typeof value === 'number' && !Number.isFinite(value))) {
    fail('derived', 'Every numeric input must be a finite number.');
  }

  for (const field of activeFields(inputs)) {
    const limit = SIZING_LIMITS[field];
    const value = valueOf(inputs, field);
    if (!Number.isFinite(value)) continue;
    if (value < limit.min || value > limit.max) {
      const unit = limit.unit ? ` ${limit.unit}` : '';
      fail(field, `${limit.label} must be between ${fmt(limit.min)} and ${fmt(limit.max)}${unit}.`);
    }
  }

  if (!(inputs.wallUValue > 0 && inputs.ceilingUValue > 0 && inputs.floorUValue > 0)) {
    fail('derived', 'Wall, ceiling and floor U-values must be greater than zero. Check the panel thicknesses.');
  }

  if (!fieldErrors.productTargetTempC && !fieldErrors.productTemp && inputs.productTargetTempC > inputs.productTemp) {
    fail('productTargetTempC', 'Final product temperature cannot be warmer than the entering temperature for a cooling load.');
  }

  if (!fieldErrors.holdDefrostCyclesPerDay && !fieldErrors.holdDefrostDurationMin
    && inputs.holdDefrostCyclesPerDay * inputs.holdDefrostDurationMin > 1440) {
    fail('holdDefrostDurationMin', 'Defrost cycles cannot add up to more than 24 hours a day.');
  }

  const warnings: string[] = [];
  const roomTemp = roomTempOf(inputs);
  if (!fieldErrors.roomTempC && !fieldErrors.ambientTemp && roomTemp >= inputs.ambientTemp) {
    warnings.push('The room is set at or above the outdoor temperature, so walls and infiltration add no load. Check both temperatures.');
  }
  if (!fieldErrors.roomTempC && !fieldErrors.productTargetTempC && inputs.productTargetTempC < roomTemp) {
    warnings.push('The final product temperature is colder than the room air, which the room cannot reach. Check both temperatures.');
  }
  if (inputs.processingMode === 'HOLDING' && inputs.holdTargetTemp > 4 && inputs.productTargetTempC <= inputs.holdTargetTemp) {
    warnings.push('Chilled food held above 4°C is in the danger zone. Confirm the room temperature.');
  }
  if (inputs.infiltrationAirflowM3h === 0) {
    warnings.push('Infiltration airflow is zero, so door and air-leakage load is left out. Enter the design airflow for a realistic load.');
  }
  if (inputs.defrostHeaterPowerKw === 0 && inputs.holdDefrostCyclesPerDay > 0 && roomTemp < 2) {
    warnings.push('Defrost heater power is zero, so defrost heat is left out. Enter the heater input from the evaporator data plate.');
  }

  return { issues, fieldErrors, warnings, valid: issues.length === 0 };
}
