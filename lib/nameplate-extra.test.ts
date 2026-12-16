import { describe, expect, it } from 'vitest';
import { extractPlateExtras, normaliseDecimals, readSafetyClass } from './nameplate-extra';
import { extractElectrical } from './nameplate-electrical';
import { extractNameplateData } from './refrigerantIntelligence';

// Real tesseract.js output for a Daikin EWAQ080G-XR028 chiller plate (516x387 photo), after the app's
// own preparation of greyscale, contrast stretch and a 2x upscale. Errors are kept as tesseract made them:
// the model's zero read as O, the decimal comma of "9,4 kg" lost, "2087,5" read as "2087 5" and the date's slash lost.
const DAIKIN_ENHANCED = `| 4 DAIKIN APPLIED EUROPE S.p.A.
DAIKIN Via Piani di Santa Maria, 72
00072 Ariccia (Roma) - Italia
EWAQO80G-XR028 SN CH-18H02062-KKKKXX
R410A 94kg PSlow PS high TS HP switch
GWP 2087 5 24,5bar 45 bar -30/120°C| 40,5bar
a —_—
tCO, eq 19,6 IPX4 3-50 Hz 400 V 72A
SN CH-18H02062-KKKKXX 0948 [R—
| EN Smeets a 833kg | ITALY 82018
= geenncuse gases Ll lS
[TT Contains fluorinated CH RHOD ORD ICY
`;

// Same plate, tesseract on the unprepared photo: noisier, and the decimals are lost everywhere.
const DAIKIN_RAW = `| 4 DAIKIN APPLIED EUROPE S.p.A.
DAIKIN Via Piani di Santa Maria, 72
00072 Ariccia (Roma) - Italia

EWAQDBOG-XR028 SN CH-18H02062-KKKKXX
R410A 94 kg PSlow PS high Ts HP switch
Gwp 2087.5 245bar 45 bar -30/120°C| 405bar
CO, eq 196 1PX4 3-50 Hz 400 V 72A

SN CH-18H02062-KKKKXX 0848 Cae

(I Gms A saskg | may srots

[7] Contains fluerinated CHARMOARD KIN
`;

describe('normaliseDecimals', () => {
  it('turns decimal commas into points', () => {
    expect(normaliseDecimals('R410A 9,4 kg GWP 2087,5 0,41')).toBe('R410A 9.4 kg GWP 2087.5 0.41');
  });
  it('keeps thousands separators', () => {
    expect(normaliseDecimals('1,200 W')).toBe('1200 W');
    expect(normaliseDecimals('1,200,000')).toBe('1200000');
    expect(normaliseDecimals('0,500 kg')).toBe('0.500 kg');
  });
});

describe('Daikin chiller plate (real OCR text)', () => {
  it('reads the plate from the prepared image', async () => {
    const r = await extractNameplateData(DAIKIN_ENHANCED);
    expect(r.manufacturer).toBe('Daikin');
    expect(r.model).toBe('EWAQ080G-XR028');
    expect(r.serialNumber).toBe('CH-18H02062-KKKKXX');
    expect(r.refrigerantCode).toBe('R-410A');
    // "94kg" has lost its decimal; the plate's own 19,6 tCO2e shows the charge is 9.4 kg.
    expect(r.chargeKg).toBe(9.4);
    expect(r.chargeNote).toMatch(/decimal point/i);
    expect(r.chargeKg).not.toBe(833);
    expect(r.gwp).toBe(2087.5);
    expect(r.gwpNote).toBeUndefined();
    expect(r.co2eTonnes).toBe(19.6);
    expect(r.co2eSource).toBe('read');
    expect(r.voltageV).toBe(400);
    expect(r.phase).toBeUndefined();
    expect(r.frequencyHz).toBe(50);
    expect(r.ratedCurrentA).toBe(72);
    expect(r.ipRating).toBe('IPX4');
    expect(r.psLowBar).toBe(24.5);
    expect(r.psHighBar).toBe(45);
    expect(r.manufactureDate).toBe('2018-08');
    expect(r.efficiency).toEqual([]);
    expect(r.energyClass).toBeUndefined();
    expect(r.energyConsumption).toBeUndefined();
    expect(r.ratedPowerKw).toBeUndefined();
  });

  it('never takes the 833 kg machine weight as the charge, even on the noisy read', async () => {
    const r = await extractNameplateData(DAIKIN_RAW);
    expect(r.manufacturer).toBe('Daikin');
    expect(r.serialNumber).toBe('CH-18H02062-KKKKXX');
    expect(r.refrigerantCode).toBe('R-410A');
    expect(r.chargeKg).not.toBe(833);
    expect(r.gwp).toBe(2087.5);
    expect(r.phase).toBeUndefined();
    expect(r.efficiency).toEqual([]);
    expect(r.energyConsumption).toBeUndefined();
    // The decimal was lost on both charge and pressure, so the pressures are implausible and left empty.
    expect(r.psLowBar).toBeUndefined();
  });
});

describe('charge', () => {
  it('prefers the number beside the refrigerant code', () => {
    const r = extractPlateExtras('R410A 9,4 kg\nNet weight 833 kg');
    expect(r.chargeKg).toBe(9.4);
  });
  it('ignores a machine weight with no refrigerant beside it', () => {
    expect(extractPlateExtras('Weight 833 kg\nR410A').chargeKg).toBeUndefined();
    expect(extractPlateExtras('Gross weight 62 kg').chargeKg).toBeUndefined();
  });
  it('reads a labelled charge in grams', () => {
    expect(extractPlateExtras('Charge: 450 g R600a').chargeKg).toBe(0.45);
  });
});

describe('GWP and tCO2e', () => {
  it('reads the tCO2e spellings', () => {
    expect(extractPlateExtras('tCO2eq 19,6').co2eTonnes).toBe(19.6);
    expect(extractPlateExtras('t CO2 eq 19.6').co2eTonnes).toBe(19.6);
    expect(extractPlateExtras('CO2e (t) 3,2').co2eTonnes).toBe(3.2);
    expect(extractPlateExtras('tonnes CO2 equivalent: 4.1').co2eTonnes).toBe(4.1);
  });

  it('computes tCO2e when the plate lacks it, and says so', () => {
    const r = extractPlateExtras('R32 1,2 kg GWP 675');
    expect(r.co2eTonnes).toBe(0.81);
    expect(r.co2eSource).toBe('computed');
    expect(r.co2eNote).toMatch(/computed/i);
  });

  it('flags a GWP that does not match the refrigerant', () => {
    const r = extractPlateExtras('R410A 9,4 kg GWP 1430', { refrigerantCode: 'R-410A' });
    expect(r.gwp).toBe(1430);
    expect(r.gwpReference).toBe(2088);
    expect(r.gwpNote).toMatch(/differs/);
  });

  it('accepts either assessment edition and the registry value', () => {
    expect(extractPlateExtras('GWP 1924', { refrigerantCode: 'R-410A' }).gwpNote).toBeUndefined();
    expect(extractPlateExtras('GWP 2100', { catalogueGwp: 2088 }).gwpNote).toBeUndefined();
  });

  it('flags a tCO2e that disagrees with charge x GWP', () => {
    const r = extractPlateExtras('R32 1,2 kg GWP 675 tCO2e 5,0');
    expect(r.co2eTonnes).toBe(5);
    expect(r.co2eNote).toMatch(/misread/);
  });
});

describe('energy efficiency', () => {
  it('reads a split AC label', () => {
    const r = extractPlateExtras('Energy class A++\nSEER 6,1 / SCOP 4,0\nEER 3.21 W/W');
    expect(r.efficiency).toEqual([
      { metric: 'EER', value: 3.21 },
      { metric: 'SEER', value: 6.1 },
      { metric: 'SCOP', value: 4 },
    ]);
    expect(r.energyClass).toBe('A++');
  });
  it('does not mistake a model number for a metric', () => {
    expect(extractPlateExtras('COPELAND ZB45 SEERA').efficiency).toEqual([]);
  });
  it('drops a metric that is printed twice with different values', () => {
    expect(extractPlateExtras('EER 3.2\nEER 4.1').efficiency).toEqual([]);
  });
  it('ignores a climate class', () => {
    expect(extractPlateExtras('Climate class SN').energyClass).toBeUndefined();
  });
});

describe('energy consumption', () => {
  it('reads annual consumption', () => {
    expect(extractPlateExtras('Energy consumption 150 kWh/annum').energyConsumption).toEqual({ value: 150, unit: 'kWh/year' });
    expect(extractPlateExtras('Annual 1,200 kWh/year').energyConsumption).toEqual({ value: 1200, unit: 'kWh/year' });
  });
  it('reads daily consumption with the unit first', () => {
    expect(extractPlateExtras('kWh/24h 0,41').energyConsumption).toEqual({ value: 0.41, unit: 'kWh/24h' });
  });
  it('reuses the electrical reading for rated power, keeping thousands', () => {
    expect(extractElectrical('Rated input power 1,200 W').ratedPowerKw).toBe(1.2);
    expect(extractElectrical('Rated input 1,05 kW').ratedPowerKw).toBe(1.05);
  });
});

describe('other plate values', () => {
  it('sets three phase only when the plate says so', () => {
    expect(extractElectrical('400 V 50 Hz').phase).toBeUndefined();
    expect(extractElectrical('3N~ 400 V').phase).toBe('three');
    expect(extractElectrical('400V 3Ph').phase).toBe('three');
  });
  it('does not read a dual supply frequency', () => {
    expect(extractPlateExtras('220-240V 50/60 Hz').frequencyHz).toBeUndefined();
    expect(extractPlateExtras('230V~ 50Hz').frequencyHz).toBe(50);
  });
  it('reads pressures inline', () => {
    const r = extractPlateExtras('PS high 42,0 bar PS low 18 bar');
    expect(r.psHighBar).toBe(42);
    expect(r.psLowBar).toBe(18);
  });
});

// Real tesseract.js output for a Unitherm split AC plate photographed off a phone screen (900x1600, blurred, tilted).
// UP2 is the app's own preparation (greyscale, stretch, 2x); RAW is the unprepared photo.
const UNITHERM_ENHANCED = `i
|
< UNITHERM |
SPLIT TYPE AIR CONDITIONER | |
UNI-RAC1Z |
Indoor | UMI-RAC12I |
Owidoor | O/UNI-RAC12S
J Cooling | Heating |
DECK % 120008417 2000980577 |
(S (2700~12000A(2700~4 30) |
5,0A 5 0A
pe r
a 1060W 10800
4 Rated Power pu 1050w | 1650W
4 Indoor Alr Volume 650m7h
Max Pressure 1 OMPa -
: 390B(A
| 47dB(A
Wont [oor Toa
245k v
RaledVollage ~~ 220-240V~
= WRefrigerant/Charge R410A/0,865kg
p WOutdoor Unit Water Proof Protection |PX4
UNI-RAC12]
| go ! 1 | 1 | | | |
`;

const UNITHERM_RAW = `cling
< UNITHERM
1
BPLIT TYPE AIR CONDITIONER |
"UNI-RAC 121
Indoor | UNI-RAC12I h
Owidoor | O/UNI-RAC12I
Cooling T Heating
| 120008 I 1200081n ||
2 ZN ASE) (2700~120004(2700-1 300) |
ay 50h | 50h
Fed (Curent 09-78) | (0978)
#4 1060 1050
7 1 Rated Power input] 1950 | 1650W
wr Indoor Alr Volume 850mih
Max. Pressure 1 0MPa
47dB(A
og [ocr 75a]
[Outdoor | 24.5kg |
Ralod Vollago 220-2407]
| Wirigerant/Charge R410A/0,865kg
p Outdoor Unfit Water Proof Protection IPX4)
UNI-RAC 12]
y — 1) [] |
4 BE —
i E
4 |
~ |
`;

// The plate as a person reads it, to check the table logic the blurred photo cannot exercise.
const UNITHERM_CLEAN = `UNITHERM
SPLIT TYPE AIR CONDITIONER
UNI-RAC12I
Indoor UNI-RAC12I
Outdoor O/UNI-RAC12I
Cooling | Heating
Capacity 12000Btu/h (2700~13000W) | 12000Btu/h (2700~13000W)
Current 5.0A (0.9~7.8) | 5.0A (0.9~7.8)
Power Input 1050W (200~1650) | 1050W (200~1650)
Rated Power Input 1650W | 1650W
Rated Current 8.5A | 8.5A
Indoor Air Volume 650m3/h
Max. Pressure Discharge 4.5MPa Suction 1.9MPa
Noise Indoor 39dB(A) Outdoor 47dB(A)
Weight Indoor 7.5kg Outdoor 24.5kg
Rated Voltage 220-240V~
Rated Frequency 50Hz
Refrigerant/Charge R410A/0,865kg
Outdoor Unit Water Proof Protection IPX4
UNI-RAC12I`;

describe('Unitherm split AC plate (phone-screen photo)', () => {
  it('reads what survives on the prepared image and leaves the rest empty', async () => {
    const r = await extractNameplateData(UNITHERM_ENHANCED);
    expect(r.manufacturer).toBe('Unitherm');
    expect(r.refrigerantCode).toBe('R-410A');
    expect(r.chargeKg).toBe(0.865);
    expect(r.ipRating).toBe('IPX4');
    expect(r.voltageV).toBe(240);
    expect(r.voltageNote).toMatch(/220-240/);
    expect(r.phase).toBe('single');
    expect(r.phaseNote).toMatch(/assumed/i);
    // No serial on this plate, and the model was too blurred to repeat the same way twice: empty, not a guess.
    expect(r.serialNumber).toBeUndefined();
    expect(r.model).toBeUndefined();
    expect(r.gwp).toBe(2088);
    expect(r.gwpSource).toBe('catalogue');
    expect(r.co2eTonnes).toBe(1.81);
    expect(r.co2eSource).toBe('computed');
    // Capacity and power input did not come through, so no EER is computed.
    expect(r.efficiency).toEqual([]);
  });

  it('reads the model from the unprepared photo, where it repeats, and never reads a weight as the charge', async () => {
    const r = await extractNameplateData(UNITHERM_RAW);
    expect(r.model).toBe('UNI-RAC12I');
    expect(r.serialNumber).toBeUndefined();
    expect(r.chargeKg).toBe(0.865);
    expect(r.chargeKg).not.toBe(7.5);
    expect(r.chargeKg).not.toBe(24.5);
  });

  it('reads the whole table when the photo is clear', async () => {
    const r = await extractNameplateData(UNITHERM_CLEAN);
    expect(r.manufacturer).toBe('Unitherm');
    expect(r.model).toBe('UNI-RAC12I');
    expect(r.serialNumber).toBeUndefined();
    expect(r.refrigerantCode).toBe('R-410A');
    expect(r.chargeKg).toBe(0.865);
    expect(r.coolingCapacityKw).toBe(3.52);
    expect(r.powerInputKw).toBe(1.05);
    expect(r.ratedPowerKw).toBe(1.65);
    expect(r.ratedCurrentA).toBe(8.5);
    expect(r.frequencyHz).toBe(50);
    expect(r.psHighBar).toBe(45);
    expect(r.psLowBar).toBe(19);
    expect(r.ipRating).toBe('IPX4');
    expect(r.voltageV).toBe(240);
    expect(r.phase).toBe('single');
    expect(r.co2eTonnes).toBe(1.81);
    expect(r.co2eSource).toBe('computed');
    expect(r.efficiency).toEqual([{ metric: 'EER', value: 3.35, computed: true }]);
  });

  it('does not compute EER from a rated power input alone', async () => {
    const r = await extractNameplateData('Cooling | Heating\nCapacity 12000Btu/h | 12000Btu/h\nRated Power Input 1650W | 1650W');
    expect(r.coolingCapacityKw).toBe(3.52);
    expect(r.powerInputKw).toBeUndefined();
    expect(r.efficiency).toEqual([]);
  });

  it('never infers three phase from 400 V', () => {
    expect(extractElectrical('Rated Voltage 400V~ 50Hz').phase).toBeUndefined();
    expect(extractElectrical('Rated Voltage 208-230V~').phase).toBeUndefined();
  });
});

describe('safety class', () => {
  it('fills the class from the catalogue when the plate prints none', async () => {
    const daikin = await extractNameplateData(DAIKIN_ENHANCED);
    expect(daikin.safetyClass).toBe('A1');
    expect(daikin.safetyClassSource).toBe('catalogue');
    const unitherm = await extractNameplateData(UNITHERM_ENHANCED);
    expect(unitherm.safetyClass).toBe('A1');
    expect(unitherm.safetyClassSource).toBe('catalogue');
    const propane = await extractNameplateData('Refrigerant R290 0,15 kg');
    expect(propane.safetyClass).toBe('A3');
    expect(propane.safetyClassSource).toBe('catalogue');
  });

  it('reads a printed class', async () => {
    const r = await extractNameplateData('Refrigerant R32 0,62 kg\nSafety class A2L');
    expect(r.safetyClass).toBe('A2L');
    expect(r.safetyClassSource).toBe('read');
    expect(r.safetyClassNote).toBeUndefined();
    expect(readSafetyClass('Group A3').value).toBe('A3');
    expect(readSafetyClass('R-454B (A2L)').value).toBe('A2L');
    expect(readSafetyClass('ASHRAE 34 safety group: B2L').value).toBe('B2L');
  });

  it('keeps a printed class that disagrees with the catalogue, and flags it', async () => {
    const r = await extractNameplateData('Refrigerant R410A 9,4 kg\nSafety group A2L');
    expect(r.safetyClass).toBe('A2L');
    expect(r.safetyClassSource).toBe('read');
    expect(r.safetyClassNote).toMatch(/catalogue lists R-410A as A1/);
  });

  it('ignores an A1 or B2 that is not a safety class', async () => {
    expect(readSafetyClass('MODEL XA1-200\nFuse T B2 250V\nEnergy class A1').value).toBeUndefined();
    const r = await extractNameplateData('MODEL: XA1-200\nRefrigerant R32 0,62 kg');
    expect(r.safetyClass).toBe('A2L');
    expect(r.safetyClassSource).toBe('catalogue');
  });
});
