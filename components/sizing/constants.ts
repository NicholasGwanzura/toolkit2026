import { ArrowUpDown, Calculator, Droplets, Gauge, Thermometer, type LucideIcon } from 'lucide-react';
import type { SizingCalculator } from '@/lib/sizing-session';

export const CALCULATOR_TABS: { id: SizingCalculator; label: string; icon: LucideIcon }[] = [
  { id: 'wizard', label: 'Cooling Load', icon: Calculator },
  { id: 'superheat', label: 'Superheat & Subcooling', icon: Thermometer },
  { id: 'pt-chart', label: 'P-T Chart', icon: Gauge },
  { id: 'leak-rate', label: 'Leak Rate & CO2-eq', icon: Droplets },
  { id: 'converter', label: 'Unit Converter', icon: ArrowUpDown },
];

export const CALCULATOR_LABELS = Object.fromEntries(CALCULATOR_TABS.map((tab) => [tab.id, tab.label])) as Record<SizingCalculator, string>;

export const WIZARD_STEPS = [
  { num: 1, label: 'Job And Room' },
  { num: 2, label: 'Site And Product' },
  { num: 3, label: 'Result' },
] as const;
