import { PlannerSafetyChecklistItem, type RefrigerantSafetyClass } from '@/types/index';

const FLAMMABLE: RefrigerantSafetyClass[] = ['A2L', 'A2', 'A3', 'B2L', 'B2', 'B3'];

// Default pre-job checklist template applied to every new job. Nothing starts ticked: each item is
// confirmed on its own, on site.
export const DEFAULT_PLANNER_SAFETY_CHECKLIST: PlannerSafetyChecklistItem[] = [
  { id: 'pcl-1', label: 'PPE confirmed', required: true, completed: false, appliesTo: 'all' },
  { id: 'pcl-2', label: 'Ventilation verified', required: true, completed: false, appliesTo: FLAMMABLE },
  { id: 'pcl-3', label: 'Ignition sources isolated', required: true, completed: false, appliesTo: FLAMMABLE },
  { id: 'pcl-4', label: 'Leak detector available', required: true, completed: false, appliesTo: 'all' },
  { id: 'pcl-5', label: 'Pre-job briefing signed', required: true, completed: false, appliesTo: 'all' },
];
