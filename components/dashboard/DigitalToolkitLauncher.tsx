import { ActionTile } from './DashboardCard';
import {
  BookOpen,
  Briefcase,
  CalendarDays,
  CalendarRange,
  Calculator,
  Database,
  LifeBuoy,
  Siren,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';

interface Tool {
  href: string;
  title: string;
  detail: string;
  icon: LucideIcon;
  /** Opens with no signal. */
  offline?: boolean;
}

/** The tools a technician reaches for on site, first, so the dashboard opens straight onto the work. */
export const FIELD_TOOLS: Tool[] = [
  { href: '/field-operations?tab=planner', title: 'Field Job Planner', detail: 'Plan, start and complete jobs', icon: CalendarRange },
  { href: '/field-toolkit', title: 'Field Toolkit', detail: 'Log gas, checklists, installations and evidence', icon: Briefcase },
  { href: '/refrigerants', title: 'Refrigerant Catalogue', detail: 'Properties, GWP and safety class', icon: Database },
  { href: '/sizing-tool', title: 'Commercial Refrigeration Sizing Tool', detail: 'Cold room and freezer loads', icon: Calculator },
  { href: '/learn', title: 'Learning Hub', detail: 'Courses and exams', icon: BookOpen },
  { href: '/events', title: 'Events Calendar', detail: 'Training sessions and events', icon: CalendarDays },
  { href: '/safety-center', title: 'Safety Center', detail: 'Checks, incidents and guidance', icon: LifeBuoy },
  { href: '/emergency-mode', title: 'Emergency Mode', detail: 'Safety steps that work offline', icon: Siren, offline: true },
]

export function DigitalToolkitLauncher() {
  return (
    <nav aria-label="Toolkit quick access" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {FIELD_TOOLS.map((tool) => (
        <ActionTile
          key={tool.href}
          href={tool.href}
          title={tool.title}
          detail={tool.detail}
          icon={tool.icon}
          compact
          offline={tool.offline && (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#5A7D5A]/40 bg-[#EEF3EE] px-2 py-0.5 text-xs font-semibold text-[#2F4A2F]">
              <WifiOff className="h-3 w-3" aria-hidden="true" /> Works offline
            </span>
          )}
        />
      ))}
    </nav>
  );
}
