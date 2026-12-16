// International days the RAC sector marks every year. Dates are fixed by the UN or the sponsoring body.
export interface KeyDate {
  month: number;
  day: number;
  name: string;
  body: string;
}

export const KEY_DATES: KeyDate[] = [
  { month: 4, day: 22, name: 'Earth Day', body: 'A day of action for the environment, observed worldwide since 1970.' },
  {
    month: 4,
    day: 28,
    name: 'World Day for Safety and Health at Work',
    body: 'An ILO day for safe working practice, including handling flammable and high-pressure refrigerants.',
  },
  {
    month: 6,
    day: 5,
    name: 'World Environment Day',
    body: 'The UN Environment Programme’s main day for environmental awareness and action.',
  },
  {
    month: 6,
    day: 26,
    name: 'World Refrigeration Day',
    body: 'Recognises the refrigeration, air-conditioning and heat pump sector and the technicians who keep it running.',
  },
  {
    month: 9,
    day: 7,
    name: 'International Day of Clean Air for Blue Skies',
    body: 'A UN day on air quality and its links to climate and health.',
  },
  {
    month: 9,
    day: 16,
    name: 'World Ozone Day',
    body: 'The International Day for the Preservation of the Ozone Layer, marking the signing of the Montreal Protocol in 1987.',
  },
];

export interface KeyDateOccurrence extends KeyDate {
  /** YYYY-MM-DD */
  key: string;
}

/** Every key date falling in the given years, as YYYY-MM-DD keys, in date order. */
export function keyDatesForYears(years: number[]): KeyDateOccurrence[] {
  const out: KeyDateOccurrence[] = [];
  for (const y of years) {
    for (const k of KEY_DATES) {
      out.push({ ...k, key: `${y}-${String(k.month).padStart(2, '0')}-${String(k.day).padStart(2, '0')}` });
    }
  }
  return out.sort((a, b) => a.key.localeCompare(b.key));
}
