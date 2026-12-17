'use client';

import { MapPin } from 'lucide-react';
import {
  CLIMATE_LEVELS, CLIMATE_SOURCE_NOTE, PROVINCES, DESIGN_ESTIMATE_OFFSET_C, findTown, highIsDesign, sizingHighC, matchesSite, siteConditions, townsInProvince,
  type ClimateLevel, type SiteConditions as Conditions,
} from '@/lib/zimbabwe-climate';
import type { SiteSelection } from '@/lib/sizing-session';
import { ChipGroup, GroupTitle, HelpNote, SelectField } from './fields';
import { useState } from 'react';

interface Props {
  site: SiteSelection;
  current: Conditions;
  /** Called with the new selection and the outdoor conditions it sets. */
  onPick: (site: SiteSelection, conditions: Conditions) => void;
}

/** Province, town and Low / Mid / High outdoor conditions. Anything typed by hand afterwards shows as Custom. */
export function SiteConditionsPicker({ site, current, onPick }: Props) {
  const town = findTown(site.townId ?? '');
  const [picked, setPicked] = useState('');
  const province = town?.province ?? picked;
  const custom = !town || !matchesSite(current, town, site.level);

  const chooseProvince = (name: string) => {
    setPicked(name);
    const first = townsInProvince(name)[0];
    if (first) onPick({ townId: first.id, level: site.level }, siteConditions(first, site.level));
  };
  const chooseTown = (id: string) => {
    const next = findTown(id);
    if (next) onPick({ townId: id, level: site.level }, siteConditions(next, site.level));
  };
  const chooseLevel = (level: ClimateLevel) => {
    if (town) onPick({ townId: town.id, level }, siteConditions(town, level));
    else onPick({ townId: null, level }, current);
  };

  const towns = townsInProvince(province);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <GroupTitle>Site Location</GroupTitle>
        <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm font-semibold ${custom ? 'border-[#B45309]/50 text-[#B45309]' : 'border-[#5A7D5A]/50 text-[#3F5C3F]'}`}>
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {custom ? 'Custom' : `${town!.town}, ${town!.province} · ${CLIMATE_LEVELS[site.level].label}`}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Province"
          value={province}
          onChange={chooseProvince}
          options={[{ value: '', label: 'Select Province' }, ...PROVINCES.map((name) => ({ value: name, label: name }))]}
        />
        <SelectField
          label="Town"
          value={town?.id ?? ''}
          onChange={chooseTown}
          options={towns.length ? towns.map((t) => ({ value: t.id, label: `${t.town} (${t.altitudeM} m)` })) : [{ value: '', label: 'Select a province first' }]}
        />
      </div>
      <ChipGroup
        label="Outdoor Temperature Level"
        value={site.level}
        onChange={chooseLevel}
        options={(['low', 'mid', 'high'] as ClimateLevel[]).map((level) => ({
          value: level,
          label: CLIMATE_LEVELS[level].label,
          sub: town ? `${level === 'low' ? town.lowC : level === 'mid' ? town.midC : sizingHighC(town)}°C` : undefined,
        }))}
      />
      <HelpNote>
        High is the default because the plant must cope with the hottest hours of the year. Low is for checking condenser head-pressure control and winter operation.
        Choosing a town sets outdoor temperature, humidity and site pressure from its climate record and altitude, and locks them. For a site not on the list, choose Enter By Hand. {CLIMATE_SOURCE_NOTE}
      </HelpNote>
      {town && (
        <p className="text-xs text-[#78716C]">
          Station: {town.station}.{' '}
          {highIsDesign(town)
            ? 'High is the ASHRAE 0.4% cooling design temperature.'
            : `High is an estimated design temperature: the hottest month's mean daily maximum (${town.highC}°C, WMO normals) plus ${DESIGN_ESTIMATE_OFFSET_C}°C, the average gap at the two ASHRAE stations. ASHRAE has no station here.`}
        </p>
      )}
    </div>
  );
}
