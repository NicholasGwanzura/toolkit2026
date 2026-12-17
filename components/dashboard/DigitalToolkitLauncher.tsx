import { ActionTile } from './DashboardCard';
import {
  Briefcase,
  CalendarRange,
  Calculator,
  GraduationCap,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { BADGE_SIZE } from '@/components/ui/compact';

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
  { href: '/field-operations?tab=planner', title: 'My Job Planner', detail: 'Plan, start and complete jobs', icon: CalendarRange },
  { href: '/field-toolkit', title: 'Field Toolkit', detail: 'Log gas, checklists, installations and evidence', icon: Briefcase },
  { href: '/sizing-tool', title: 'Commercial Refrigeration Sizing Tool', detail: 'Cold room and freezer loads', icon: Calculator },
  { href: '/learn', title: 'Learning Hub', detail: 'Courses, exams and CPD', icon: GraduationCap },
]

export function DigitalToolkitLauncher() {
  return (
    <nav aria-label="Toolkit quick access" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {FIELD_TOOLS.map((tool) => (
        <ActionTile
          key={tool.href}
          href={tool.href}
          title={tool.title}
          detail={tool.detail}
          icon={tool.icon}
          compact
          offline={tool.offline && (
            <span className={`${BADGE_SIZE} mt-1.5 gap-1 border-[#5A7D5A]/40 bg-[#EEF3EE] text-[#2F4A2F]`}>
              <WifiOff className="h-3 w-3" aria-hidden="true" /> Works offline
            </span>
          )}
        />
      ))}
    </nav>
  );
}
