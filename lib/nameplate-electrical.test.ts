import { describe, expect, it } from 'vitest';
import { extractElectrical } from './nameplate-electrical';

describe('extractElectrical', () => {
  it('reads a split AC plate', () => {
    const r = extractElectrical(`DAIKIN INVERTER SPLIT
MODEL FTXM35
Cooling Capacity 3.5 kW   Heating Capacity 4.0 kW
Rated Input 1.05 kW
220-240V~ 50Hz 1Ph
Refrigerant R32 0.62kg`);
    expect(r.voltageV).toBe(240);
    expect(r.voltageNote).toMatch(/220-240.*240 V/);
    expect(r.phase).toBe('single');
    expect(r.ratedPowerKw).toBe(1.05);
    expect(r.coolingCapacityKw).toBe(3.5);
  });

  it('reads a commercial three-phase condensing unit', () => {
    const r = extractElectrical(`CONDENSING UNIT CU-45
380-415 V 3N~ 50 Hz
Power Input: 11.2 kW
Cooling capacity (cooling) 36.5 kW
R404A`);
    expect(r).toMatchObject({ voltageV: 415, phase: 'three', ratedPowerKw: 11.2, coolingCapacityKw: 36.5 });
  });

  it('reads a fridge with no capacity', () => {
    const r = extractElectrical('Refrigerator\n230V/1Ph/50Hz\nRated power 150W\nR600a 45g');
    expect(r.voltageV).toBe(230);
    expect(r.voltageNote).toBeUndefined();
    expect(r.phase).toBe('single');
    expect(r.ratedPowerKw).toBe(0.15);
    expect(r.coolingCapacityKw).toBeUndefined();
  });

  it('converts W and BTU/h', () => {
    const r = extractElectrical('Power input 980W\nCooling capacity 12000 BTU/h\n115 V 60Hz');
    expect(r.ratedPowerKw).toBe(0.98);
    expect(r.coolingCapacityKw).toBe(3.52);
    expect(r.voltageV).toBe(115);
  });

  it('does not take heating figures as cooling or rated power', () => {
    const r = extractElectrical('Heating Capacity 5.6 kW\nHeating Input 1.6 kW');
    expect(r.coolingCapacityKw).toBeUndefined();
    expect(r.ratedPowerKw).toBeUndefined();
  });

  it('leaves conflicting voltages, phases and power empty', () => {
    const r = extractElectrical('230V 400V\n1Ph and 3Ph\nRated input 1.2 kW\nPower input 2.4 kW');
    expect(r.voltageV).toBeUndefined();
    expect(r.phase).toBeUndefined();
    expect(r.ratedPowerKw).toBeUndefined();
  });

  it('ignores VA ratings and implausible values', () => {
    expect(extractElectrical('Transformer 230 VA').voltageV).toBeUndefined();
    expect(extractElectrical('Rated power 900000 kW').ratedPowerKw).toBeUndefined();
  });

  it('reads phase words', () => {
    expect(extractElectrical('THREE PHASE').phase).toBe('three');
    expect(extractElectrical('Single phase').phase).toBe('single');
  });
});
