import { ActionTile } from './DashboardCard';
import {
  ClipboardCheck,
  Droplets,
  Factory,
  FileBarChart,
  ShieldCheck,
  Siren,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';

interface Destination {
  href: string;
  title: string;
  detail: string;
  icon: LucideIcon;
}

/** The admin areas used every day, so the dashboard opens one click from the work, like the technician's Quick Tools. */
export const ADMIN_DESTINATIONS: Destination[] = [
  { href: '/admin/applications', title: 'Registrations', detail: 'Review new technician applications', icon: ClipboardCheck },
  { href: '/technician-registry', title: 'Technicians', detail: 'Registry, standing and certificates', icon: Users },
  { href: '/suppliers', title: 'Suppliers', detail: 'Approved suppliers and quotas', icon: Factory },
  { href: '/admin/supplier-compliance', title: 'Supplier Compliance', detail: 'Monthly returns and certificates', icon: ShieldCheck },
  { href: '/admin/refrigerants', title: 'Refrigerants', detail: 'Reorders and approved volumes', icon: Droplets },
  { href: '/admin/accidents', title: 'Accident Reports', detail: 'Open incidents and follow-up', icon: Siren },
  { href: '/admin', title: 'Compliance Report', detail: 'National figures and PDF export', icon: FileBarChart },
  { href: '/admin/invites', title: 'Invite Users', detail: 'Add admins, officers and trainers', icon: UserPlus },
];

export function AdminQuickAccess() {
  return (
    <nav aria-label="Admin quick access" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {ADMIN_DESTINATIONS.map((item) => (
        <ActionTile key={item.href} href={item.href} title={item.title} detail={item.detail} icon={item.icon} compact />
      ))}
    </nav>
  );
}
