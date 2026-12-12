// The inputs and assumptions printed in the sizing report, as plain rows so they can be tested.
import { INSULATION_TYPES } from '@/lib/panel-insulation';
import { JobTypeLabels, ProcessingModeLabels, type SizingInputs } from '@/types/index';

export type ReportRow = [label: string, value: string];
export interface ReportGroup { title: string; rows: ReportRow[] }

const n = (value: number, digits = 1) => String(Number(value.toFixed(digits)));

export function reportInputGroups(inputs: SizingInputs, roomTempC: number, loadHours: number): ReportGroup[] {
  const mode: ReportRow[] = [
    ['Job Type', JobTypeLabels[inputs.jobType]],
    ['Use', ProcessingModeLabels[inputs.processingMode]],
    ['Room Air Temperature', `${n(roomTempC)}°C`],
    ['Room Humidity', `${n(inputs.holdRH, 0)}%`],
  ];
  if (inputs.processingMode === 'BLASTING') {
    mode.push(['Blast Cycle', `${n(inputs.blastCycleDurationMinutes, 0)} min`], ['Blast Air Velocity', `${n(inputs.blastAirVelocity)} m/s`]);
    if (inputs.blastPharmaMode) mode.push(['Pharmaceutical Mode', 'On']);
  } else if (inputs.processingMode === 'FREEZING' && inputs.freezeBioStorage) {
    mode.push(['Biological Storage', 'On']);
  }

  return [
    { title: 'Job And Room', rows: [
      ...mode,
      ['Room Size', `${n(inputs.roomWidth)} × ${n(inputs.roomLength)} × ${n(inputs.roomHeight)} m`],
    ] },
    { title: 'Envelope', rows: [
      ['Insulation', INSULATION_TYPES[inputs.insulationType].label],
      ['Walls', `${n(inputs.wallPanelMm, 0)} mm, U ${inputs.wallUValue.toFixed(3)} W/m²·K`],
      ['Ceiling', `${n(inputs.ceilingPanelMm, 0)} mm, U ${inputs.ceilingUValue.toFixed(3)} W/m²·K`],
      ['Floor', `${n(inputs.floorInsulationMm, 0)} mm, U ${inputs.floorUValue.toFixed(3)} W/m²·K`],
      ['Above Ceiling / Under Floor', `${n(inputs.ceilingBoundaryTempC)}°C / ${n(inputs.floorBoundaryTempC)}°C`],
    ] },
    { title: 'Site', rows: [
      ['Outdoor Temperature', `${n(inputs.ambientTemp)}°C`],
      ['Outdoor Humidity', `${n(inputs.ambientRH, 0)}%`],
      ['Site Pressure', `${n(inputs.sitePressureKpa)} kPa`],
      ['Infiltration Airflow', `${n(inputs.infiltrationAirflowM3h, 0)} m³/h`],
    ] },
    { title: 'Product', rows: [
      ['Batch', `${n(inputs.productMass, 0)} kg`],
      ['Temperature', `${n(inputs.productTemp)}°C to ${n(inputs.productTargetTempC)}°C`],
      ['Pull-Down Time', `${n(loadHours, 2)} h`],
      ['Specific Heat', `${n(inputs.productCp, 2)} above / ${n(inputs.productCpFrozen, 2)} below freezing kJ/kg·K`],
      ['Freezing Point / Water', `${n(inputs.productFreezingPointC)}°C / ${n(inputs.productWaterFraction * 100, 0)}%`],
    ] },
    { title: 'Other Loads', rows: [
      ['Lights, People, Equipment', `${n(inputs.internalLoadKw, 2)} kW`],
      ['Defrost', `${n(inputs.defrostHeaterPowerKw, 2)} kW, ${n(inputs.holdDefrostCyclesPerDay, 0)} × ${n(inputs.holdDefrostDurationMin, 0)} min per day`],
      ['Design Margin', `${n(inputs.designMarginPct, 1)}%`],
    ] },
  ];
}

/** What the result rests on, in sentences a reader can check. */
export function reportAssumptions(inputs: SizingInputs, warnings: string[]): string[] {
  return [
    'Average load over the pull-down period; peak and coincident loads are not modelled.',
    inputs.designMarginPct > 0
      ? `A ${n(inputs.designMarginPct, 1)}% design margin was added to the subtotal.`
      : 'No design margin was added. Add one if the designer specifies it.',
    'Transmission is U × area × temperature difference; U-values come from panel type and thickness, with no thermal bridges.',
    'Infiltration uses moist-air enthalpy at the site pressure; it is only as good as the airflow entered.',
    'Defrost is a daily average and assumes all heater power becomes refrigeration load.',
    ...warnings,
  ];
}
