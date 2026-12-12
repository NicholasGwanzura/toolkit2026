// A short list of common refrigerants that ships with the app, so a gas can be chosen with no
// signal. Only the designation, name and ASHRAE 34 safety group are held here. GWP, ODP and the
// registry id are looked up from the server when the record syncs.
import type { Refrigerant, RefrigerantSafetyClass } from '@/types/index';

export interface CommonRefrigerant {
  code: string;
  name: string;
  safetyClass: RefrigerantSafetyClass;
}

export const COMMON_REFRIGERANTS: CommonRefrigerant[] = [
  { code: 'R-290', name: 'Propane', safetyClass: 'A3' },
  { code: 'R-32', name: 'Difluoromethane', safetyClass: 'A2L' },
  { code: 'R-744', name: 'Carbon dioxide', safetyClass: 'A1' },
  { code: 'R-600a', name: 'Isobutane', safetyClass: 'A3' },
  { code: 'R-1270', name: 'Propylene', safetyClass: 'A3' },
  { code: 'R-717', name: 'Ammonia', safetyClass: 'B2L' },
  { code: 'R-22', name: 'Chlorodifluoromethane', safetyClass: 'A1' },
  { code: 'R-134a', name: '1,1,1,2-Tetrafluoroethane', safetyClass: 'A1' },
  { code: 'R-404A', name: 'R-125/143a/134a blend', safetyClass: 'A1' },
  { code: 'R-407C', name: 'R-32/125/134a blend', safetyClass: 'A1' },
  { code: 'R-410A', name: 'R-32/125 blend', safetyClass: 'A1' },
  { code: 'R-507A', name: 'R-125/143a blend', safetyClass: 'A1' },
  { code: 'R-448A', name: 'HFC/HFO blend', safetyClass: 'A1' },
  { code: 'R-449A', name: 'HFC/HFO blend', safetyClass: 'A1' },
  { code: 'R-452A', name: 'HFC/HFO blend', safetyClass: 'A1' },
  { code: 'R-454B', name: 'R-32/1234yf blend', safetyClass: 'A2L' },
  { code: 'R-513A', name: 'R-1234yf/134a blend', safetyClass: 'A1' },
  { code: 'R-1234yf', name: '2,3,3,3-Tetrafluoropropene', safetyClass: 'A2L' },
  { code: 'R-1234ze(E)', name: 'trans-1,3,3,3-Tetrafluoropropene', safetyClass: 'A2L' },
];

const CLASSES: readonly string[] = ['A1', 'A2L', 'A2', 'A3', 'B1', 'B2L', 'B2', 'B3'];

export function asSafetyClass(value: string | null | undefined): RefrigerantSafetyClass | undefined {
  const cleaned = value?.trim().toUpperCase();
  return cleaned && CLASSES.includes(cleaned) ? (cleaned as RefrigerantSafetyClass) : undefined;
}

const normalise = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function findCommonRefrigerant(code: string | null | undefined): CommonRefrigerant | undefined {
  if (!code) return undefined;
  const wanted = normalise(code);
  return COMMON_REFRIGERANTS.find((item) => normalise(item.code) === wanted);
}

/**
 * The safety class of a chosen gas: the registry's own value when it has one, otherwise the
 * built-in list. Undefined when neither knows it, so the caller must not assume a class.
 */
export function safetyClassFor(refrigerant: Pick<Refrigerant, 'ashraeSafetyGroup' | 'ashraeCode'> | null | undefined): RefrigerantSafetyClass | undefined {
  if (!refrigerant) return undefined;
  return asSafetyClass(refrigerant.ashraeSafetyGroup) ?? findCommonRefrigerant(refrigerant.ashraeCode)?.safetyClass;
}

/** A built-in entry in the shape the picker returns. The negative id marks it as not from the registry. */
function toRefrigerant(item: CommonRefrigerant, index: number): Refrigerant {
  return {
    id: -(index + 1),
    odsName: item.name,
    ashraeCode: item.code,
    ashraeSafetyGroup: item.safetyClass,
    chemicalType: 'Common refrigerants (saved on this device)',
    formulaList: [],
    alternativeFormulaList: [],
    chemicalNameList: [],
    alternativeChemicalNameList: [],
    commonTradeNameList: [],
    realApplications: [],
    dangerSymbol: [],
    images: [],
    isHFC: false,
    isHCFC: false,
    isCFC: false,
  } as unknown as Refrigerant;
}

export function searchCommonRefrigerants(query: string): Refrigerant[] {
  const term = normalise(query);
  const lower = query.trim().toLowerCase();
  return COMMON_REFRIGERANTS.map(toRefrigerant).filter(
    (item) => !lower || (term && normalise(item.ashraeCode ?? '').includes(term)) || (item.odsName ?? '').toLowerCase().includes(lower),
  );
}

/** The registry id to send with a record, or undefined for a built-in entry. */
export function registryId(refrigerant: Pick<Refrigerant, 'id'> | null | undefined): number | undefined {
  return refrigerant && refrigerant.id > 0 ? refrigerant.id : undefined;
}

export const SAFETY_BADGE_STYLES: Record<RefrigerantSafetyClass, string> = {
  A1: 'bg-slate-100 text-slate-700',
  A2: 'bg-orange-100 text-orange-800',
  A2L: 'bg-orange-100 text-orange-800',
  A3: 'bg-red-100 text-red-800',
  B1: 'bg-amber-100 text-amber-800',
  B2: 'bg-red-100 text-red-800',
  B2L: 'bg-red-100 text-red-800',
  B3: 'bg-red-200 text-red-900',
};

/** What the two parts of an ASHRAE 34 safety group mean: the letter is toxicity, the rest flammability. */
export function describeSafetyClass(safetyClass: RefrigerantSafetyClass): { toxicity: string; flammability: string } {
  const flammability: Record<string, string> = {
    '1': 'No flame propagation',
    '2L': 'Lower flammability (mildly flammable)',
    '2': 'Flammable',
    '3': 'Higher flammability',
  };
  return {
    toxicity: safetyClass.startsWith('B') ? 'Higher toxicity' : 'Lower toxicity',
    flammability: flammability[safetyClass.slice(1)],
  };
}
