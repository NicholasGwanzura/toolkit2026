// Field unit conversions for the sizing tool's converter tab.
export type ConverterType = 'temperature' | 'pressure' | 'mass' | 'airflow' | 'energy';

export const CONVERTER_OPTIONS: Record<ConverterType, { label: string; units: string[] }> = {
  temperature: { label: 'Temperature', units: ['C', 'F', 'K'] },
  pressure: { label: 'Pressure', units: ['bar', 'psi', 'Pa'] },
  mass: { label: 'Mass', units: ['kg', 'lb'] },
  airflow: { label: 'Airflow', units: ['m3/h', 'CFM'] },
  energy: { label: 'Power', units: ['kW', 'BTU/h', 'TR'] },
};

export const BTUH_PER_KW = 3412.142;
export const KW_PER_TR = 3.51685;
export const PSI_PER_BAR = 14.5038;
export const LB_PER_KG = 2.20462;
export const M3H_PER_CFM = 1.699;

export const kwToBtuh = (kw: number) => kw * BTUH_PER_KW;
export const kwToTr = (kw: number) => kw / KW_PER_TR;
export const KW_PER_HP = 0.7457;
export const kwToHp = (kw: number) => kw / KW_PER_HP;

/** Compressor motor sizes as sold, in hp, with how the trade writes them. */
const TRADE_HP: Array<[number, string]> = [
  [0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [0.75, '3/4'], [1, '1'], [1.5, '1.5'], [2, '2'], [2.5, '2.5'], [3, '3'],
  [4, '4'], [5, '5'], [6, '6'], [7.5, '7.5'], [10, '10'], [12, '12'], [15, '15'], [20, '20'], [25, '25'], [30, '30'],
  [40, '40'], [50, '50'], [60, '60'], [75, '75'], [100, '100'], [125, '125'], [150, '150'], [200, '200'],
];

/** The smallest trade compressor size at or above the given motor input, as a label like "1/2 hp" or "7.5 hp". */
export function tradeCompressorHp(electricalKw: number): string {
  const hp = kwToHp(electricalKw);
  const match = TRADE_HP.find(([size]) => size >= hp - 1e-6);
  return `${match ? match[1] : Math.ceil(hp)} hp`;
}

export function convertValue(value: number, type: ConverterType, from: string, to: string): number {
  if (from === to) return value;

  if (type === 'temperature') {
    const celsius = from === 'C' ? value : from === 'F' ? ((value - 32) * 5) / 9 : value - 273.15;
    return to === 'C' ? celsius : to === 'F' ? (celsius * 9) / 5 + 32 : celsius + 273.15;
  }

  if (type === 'pressure') {
    const bar = from === 'bar' ? value : from === 'psi' ? value / PSI_PER_BAR : value / 100000;
    return to === 'bar' ? bar : to === 'psi' ? bar * PSI_PER_BAR : bar * 100000;
  }

  if (type === 'mass') {
    const kg = from === 'kg' ? value : value / LB_PER_KG;
    return to === 'kg' ? kg : kg * LB_PER_KG;
  }

  if (type === 'airflow') {
    const metric = from === 'm3/h' ? value : value * M3H_PER_CFM;
    return to === 'm3/h' ? metric : metric / M3H_PER_CFM;
  }

  const kw = from === 'kW' ? value : from === 'BTU/h' ? value / BTUH_PER_KW : value * KW_PER_TR;
  return to === 'kW' ? kw : to === 'BTU/h' ? kw * BTUH_PER_KW : kw / KW_PER_TR;
}
