import { describe, expect, it } from 'vitest';
import { calculateCoolingLoads, type CoolingLoadInputs } from './sizing-calculations';
import { floorUValue, panelUValue } from './panel-insulation';

const uPanel = panelUValue('PU', 100);
const uFloor = floorUValue('PU', 100);

/** The wizard's default cold room: 6 x 8 x 3.5 m, PU 100 mm, 35 C outside, 2 C inside, 5 t from 20 C in 24 h. */
const coldRoom: CoolingLoadInputs = {
  roomWidth: 6, roomLength: 8, roomHeight: 3.5,
  wallUValue: uPanel, ceilingUValue: uPanel, floorUValue: uFloor,
  ambientTemp: 35, ceilingBoundaryTempC: 35, floorBoundaryTempC: 20, roomTempC: 2,
  ambientRH: 50, roomRH: 65, sitePressureKpa: 101.325,
  infiltrationAirflowM3h: 0,
  productMass: 5000, productTemp: 20, productTargetTempC: 2,
  productCp: 3.2, productCpFrozen: 1.8, productFreezingPointC: -2, productWaterFraction: 0.7, productLoadHours: 24,
  internalLoadKw: 0, defrostHeaterPowerKw: 0, defrostDurationMin: 15, defrostCyclesPerDay: 4, designMarginPct: 0,
};

describe('transmission', () => {
  it('is U x A x dT in kW, per surface', () => {
    const r = calculateCoolingLoads(coldRoom);
    expect(r.wallAreaM2).toBeCloseTo(98, 9);
    expect(r.floorAreaM2).toBeCloseTo(48, 9);
    expect(r.wallTransmissionKw).toBeCloseTo((98 * uPanel * 33) / 1000, 9);
    expect(r.ceilingTransmissionKw).toBeCloseTo((48 * uPanel * 33) / 1000, 9);
    expect(r.floorTransmissionKw).toBeCloseTo((48 * uFloor * 18) / 1000, 9);
    expect(r.transmissionKw).toBeCloseTo(1.253, 2);
  });
  it('adds no load, and no credit, for a surface colder than the room', () => {
    const r = calculateCoolingLoads({ ...coldRoom, ambientTemp: 0, ceilingBoundaryTempC: -5, floorBoundaryTempC: 2 });
    expect(r.transmissionKw).toBe(0);
  });
});

describe('product load', () => {
  it('is sensible heat above freezing for a chilled product', () => {
    const r = calculateCoolingLoads(coldRoom);
    expect(r.productSensibleAboveFreezeKw).toBeCloseTo((5000 * 3.2 * 18) / 86400, 9);
    expect(r.productLatentKw).toBe(0);
    expect(r.productSensibleBelowFreezeKw).toBe(0);
    expect(r.productKw).toBeCloseTo(3.333, 3);
  });
  it('adds latent heat and frozen sensible heat when the product is frozen', () => {
    const r = calculateCoolingLoads({ ...coldRoom, roomTempC: -20, productTargetTempC: -18, productLoadHours: 12 });
    const above = 3.2 * 22;
    const latent = 0.7 * 333.55;
    const below = 1.8 * 16;
    expect(r.productEnergyKjKg).toBeCloseTo(above + latent + below, 9);
    expect(r.productKw).toBeCloseTo((5000 * (above + latent + below)) / (12 * 3600), 9);
    expect(r.productLatentKw).toBeCloseTo((5000 * latent) / 43200, 9);
  });
  it('has no latent term for a product that is already frozen', () => {
    const r = calculateCoolingLoads({ ...coldRoom, productTemp: -5, productTargetTempC: -18, roomTempC: -20 });
    expect(r.productLatentKw).toBe(0);
    expect(r.productSensibleAboveFreezeKw).toBe(0);
    expect(r.productSensibleBelowFreezeKw).toBeCloseTo((5000 * 1.8 * 13) / 86400, 9);
  });
  it('is zero when the product is already at its final temperature', () => {
    expect(calculateCoolingLoads({ ...coldRoom, productTemp: 2 }).productKw).toBe(0);
  });
});

describe('infiltration', () => {
  const air = { ...coldRoom, infiltrationAirflowM3h: 1000, roomTempC: 0, roomRH: 100 };
  it('matches psychrometric chart enthalpies at sea-level pressure', () => {
    const r = calculateCoolingLoads(air);
    expect(r.outdoorAirEnthalpyKjKg).toBeGreaterThan(80.3);
    expect(r.outdoorAirEnthalpyKjKg).toBeLessThan(81.3);
    expect(r.roomAirEnthalpyKjKg).toBeGreaterThan(9.2);
    expect(r.roomAirEnthalpyKjKg).toBeLessThan(9.7);
  });
  it('converts airflow to dry-air mass flow with the outdoor specific volume', () => {
    const r = calculateCoolingLoads(air);
    expect(r.dryAirMassFlowKgS).toBeCloseTo(1000 / 3600 / 0.898, 2);
    expect(r.infiltrationKw).toBeCloseTo(r.dryAirMassFlowKgS * (r.outdoorAirEnthalpyKjKg - r.roomAirEnthalpyKjKg), 9);
    expect(r.infiltrationKw).toBeGreaterThan(20);
    expect(r.infiltrationKw).toBeLessThan(23);
  });
  it('is smaller at altitude because the air is thinner', () => {
    expect(calculateCoolingLoads({ ...air, sitePressureKpa: 86 }).infiltrationKw).toBeLessThan(calculateCoolingLoads(air).infiltrationKw);
  });
  it('is zero without airflow, and never negative when the air outside is cooler', () => {
    expect(calculateCoolingLoads(coldRoom).infiltrationKw).toBe(0);
    expect(calculateCoolingLoads({ ...air, ambientTemp: -5, ambientRH: 30 }).infiltrationKw).toBe(0);
  });
  it('stays finite at saturation and very low pressure', () => {
    expect(Number.isFinite(calculateCoolingLoads({ ...air, ambientRH: 100, sitePressureKpa: 60, ambientTemp: 55 }).infiltrationKw)).toBe(true);
  });
});

describe('internal, defrost and margin', () => {
  it('averages the defrost heater over 24 hours', () => {
    const r = calculateCoolingLoads({ ...coldRoom, defrostHeaterPowerKw: 6, defrostCyclesPerDay: 4, defrostDurationMin: 20 });
    expect(r.defrostKw).toBeCloseTo((6 * 20 * 4) / 1440, 9);
  });
  it('applies the margin to the subtotal only', () => {
    const base = calculateCoolingLoads({ ...coldRoom, internalLoadKw: 1, defrostHeaterPowerKw: 3 });
    const m = calculateCoolingLoads({ ...coldRoom, internalLoadKw: 1, defrostHeaterPowerKw: 3, designMarginPct: 10 });
    expect(m.subtotalKw).toBeCloseTo(base.subtotalKw, 9);
    expect(m.designMarginKw).toBeCloseTo(base.subtotalKw * 0.1, 9);
    expect(m.totalKw).toBeCloseTo(base.subtotalKw * 1.1, 9);
  });
  it('sums every part into the subtotal', () => {
    const r = calculateCoolingLoads({ ...coldRoom, infiltrationAirflowM3h: 500, internalLoadKw: 0.8, defrostHeaterPowerKw: 4 });
    expect(r.subtotalKw).toBeCloseTo(r.transmissionKw + r.productKw + r.infiltrationKw + r.internalKw + r.defrostKw, 9);
  });
});
