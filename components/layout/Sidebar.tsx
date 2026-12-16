'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, ChevronDown, LifeBuoy, UserCircle, WifiOff, X } from 'lucide-react';
import { useAuth, logout } from '@/lib/auth';
import { useEmergencyMode } from '@/lib/emergencyMode';
import { UserProfileModal } from '@/components/UserProfileModal';
import { useAdminActionQueue, type AdminActionItem } from '@/lib/api';
import { activeHref, roleName, sectionsForRole, showsEmergencyMode, type BadgeKey, type NavItem, type NavSection } from './sidebar-nav';

interface SidebarProps {
    onClose?: () => void;
}

function badgeCountsFromQueue(items: AdminActionItem[] | undefined, emailProblems = 0): Record<BadgeKey, number> {
    const count = (key: string) => items?.find((item) => item.key === key)?.count ?? 0;
    return {
        applications: count('applications'),
        // Not a review task: reported by the API on its own and shown muted on the Email Log item.
        emailProblems,
        cocRequests: count('cocRequests'),
        certificateRequests: count('certificateApprovals') + count('certificatesToIssue'),
        courseApprovals: count('courseApprovals'),
        trainingApprovals: count('trainingApprovals'),
        reorderReviews: count('reorderReviews'),
        supplierCompliance: count('supplierCompliance'),
        openAccidents: count('openAccidents'),
        rewardRequests: count('rewardRequests'),
    };
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309]';
const STORAGE_KEY = 'coolpro_nav_sections';

function readStoredSections(): Record<string, boolean> {
    if (typeof window === 'undefined') return {};
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
    } catch {
        return {};
    }
}

function NavLink({
    item,
    current,
    badges,
    onClose,
}: {
    item: NavItem;
    current: string | null;
    badges: Record<BadgeKey, number>;
    onClose?: () => void;
}) {
    const badgeCount = item.badge ? badges[item.badge] : 0;
    const isActive = item.href === current;
    return (
        <Link
            href={item.href}
            onClick={onClose}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
                'group relative flex min-h-9 items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] transition-colors duration-150',
                FOCUS,
                isActive ? 'bg-white/10 font-semibold text-white' : 'font-medium text-[#D6D3D1] hover:bg-white/5 hover:text-white'
            )}
        >
            {isActive && <span className="absolute inset-y-1 left-0 w-0.5  bg-[#A3BFA3]" aria-hidden="true" />}
            <item.icon className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-[#A3BFA3]' : 'text-[#A8A29E] group-hover:text-white')} aria-hidden="true" />
            <span className="line-clamp-2 leading-tight">{item.name}</span>
            {badgeCount > 0 && (
                <span
                    className={cn(
                        'ml-auto inline-flex h-5 min-w-5 items-center justify-center  px-1.5 text-[11px] font-semibold tabular-nums',
                        item.muted ? 'border border-white/15 text-[#A8A29E]' : 'bg-white text-[#1C1917]'
                    )}
                    aria-label={item.muted ? `${badgeCount} delivery problems` : `${badgeCount} items waiting for review`}
                >
                    {badgeCount}
                </span>
            )}
        </Link>
    );
}

function NavSectionGroup({
    section,
    index,
    current,
    waiting,
    badges,
    isOpen,
    onToggle,
    onClose,
}: {
    section: NavSection;
    index: number;
    current: string | null;
    /** Items waiting for review anywhere in this section (health signals excluded). */
    waiting: number;
    badges: Record<BadgeKey, number>;
    isOpen: boolean;
    onToggle: () => void;
    onClose?: () => void;
}) {
    const items = (
        <div className="space-y-px">
            {section.items.map(item => (
                <NavLink key={item.href} item={item} current={current} badges={badges} onClose={onClose} />
            ))}
        </div>
    );
    if (!section.label) return <div>{items}</div>;

    const panelId = `nav-section-${index}`;
    return (
        <div>
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className={cn('flex min-h-8 w-full items-center gap-2 rounded-md px-3 text-left text-xs font-medium text-[#A8A29E] transition-colors hover:bg-white/5 hover:text-white', FOCUS)}
            >
                <span className="truncate">{section.label}</span>
                {waiting > 0 && !isOpen && (
                    <span className="text-xs font-semibold tabular-nums text-white" aria-label={`${waiting} items waiting for review`}>{waiting}</span>
                )}
                <ChevronDown className={cn('ml-auto h-3.5 w-3.5 transition-transform', isOpen ? 'rotate-180' : '')} aria-hidden="true" />
            </button>
            <div id={panelId} hidden={!isOpen} className="mt-0.5">{isOpen && items}</div>
        </div>
    );
}

export function Sidebar({ className, onClose }: SidebarProps & { className?: string }) {
    const pathname = usePathname();
    const { user } = useAuth();
    // No role yet means still loading: show nothing rather than guessing the wrong menu.
    const role = user?.role ?? null;
    const { emergencyMode, toggleEmergencyMode } = useEmergencyMode();
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    // Sections render only once the role is known (after sign-in resolves on the client), so reading
    // the saved state here cannot disagree with the server render.
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(readStoredSections);
    const { data: actionQueue } = useAdminActionQueue(role === 'org_admin');
    const badges = useMemo(() => badgeCountsFromQueue(actionQueue?.items, actionQueue?.email?.problems), [actionQueue]);

    const visibleSections = useMemo(() => (role ? sectionsForRole(role) : []), [role]);
    const current = useMemo(() => activeHref(visibleSections.flatMap(section => section.items), pathname), [visibleSections, pathname]);

    const toggleSection = (key: string, nextOpen: boolean) => {
        setExpandedSections(prev => {
            const next = { ...prev, [key]: nextOpen };
            try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage blocked: state still works for this visit */ }
            return next;
        });
    };

    return (
        <div className={cn('flex h-full min-h-0 flex-col border-r border-[#292524] bg-[#1C1917] text-[#F5F5F4]', className)}>
            {/* Logo */}
            <div className="flex h-14 flex-shrink-0 items-center border-b border-[#292524] px-4">
                <div className="flex w-full items-center justify-between">
                    <Link href="/dashboard" className={cn('flex items-center gap-2.5 rounded-md', FOCUS)} aria-label="Go to dashboard">
                        <div className="flex flex-shrink-0 items-center gap-2">
                            <Image
                                src="/logos/ministry-of-environment.jpeg"
                                alt="Ministry of Environment, Climate and Wildlife"
                                width={28}
                                height={28}
                                className="h-7 w-7 rounded-full object-cover"
                            />
                            <span className="h-6 w-px bg-white/15" />
                            <Image
                                src="/logos/hevacraz-logo.jpeg"
                                alt="HEVACRAZ"
                                width={28}
                                height={28}
                                className="h-7 w-7 rounded-full object-cover"
                            />
                        </div>
                    </Link>
                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close navigation"
                            className={cn('flex h-11 w-11 items-center justify-center rounded-lg text-[#D6D3D1] transition-colors hover:bg-white/10 hover:text-white lg:hidden', FOCUS)}
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>

            {/* Navigation: scrolls on its own, so the user card below never covers an item. */}
            <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2.5 [scrollbar-color:#44403C_transparent] [scrollbar-width:thin]" aria-label="Primary navigation">
                {!role && (
                    <div className="space-y-2 px-1" aria-label="Loading navigation">
                        {[0, 1, 2, 3, 4].map(item => <div key={item} className="h-8 animate-pulse rounded-md bg-white/10" />)}
                    </div>
                )}
                <div className="space-y-2">
                    {visibleSections.map((section, i) => {
                        const key = section.label ?? `primary-${i}`;
                        const hasActiveItem = section.items.some(item => item.href === current);
                        // Muted badges are health signals, not review work: they do not count toward the group total.
                        const waiting = section.items.reduce((sum, item) => sum + (item.badge && !item.muted ? badges[item.badge] : 0), 0);
                        // Administrators have many groups: open the one in use and the queues. Other roles have few, so all open.
                        const defaultOpen = role !== 'org_admin' || hasActiveItem || waiting > 0 || section.label === 'Reviews';
                        const isOpen = !section.label || (expandedSections[key] ?? defaultOpen);

                        return (
                            <NavSectionGroup
                                key={key}
                                section={section}
                                index={i}
                                current={current}
                                waiting={waiting}
                                badges={badges}
                                isOpen={isOpen}
                                onToggle={() => toggleSection(key, !isOpen)}
                                onClose={onClose}
                            />
                        );
                    })}
                </div>
            </nav>

            {/* Emergency Mode: for people on site or teaching it, not suppliers or admin oversight */}
            {role && showsEmergencyMode(role) && (
                <div className="flex-shrink-0 space-y-1 border-t border-[#292524] px-2 py-2">
                    {emergencyMode && (
                        <Link href="/emergency-mode" onClick={onClose} className={cn('flex min-h-9 items-center gap-2.5 rounded-md px-3 py-1.5 text-[13px] font-semibold text-[#F5F5F4] transition-colors hover:bg-white/5', FOCUS)}>
                            <LifeBuoy className="h-4 w-4 flex-shrink-0 text-[#F59E0B]" aria-hidden="true" />
                            Open Emergency Guide
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={toggleEmergencyMode}
                        aria-pressed={emergencyMode}
                        className={cn(
                            'flex min-h-9 w-full items-center gap-2.5 rounded-md border px-3 py-1.5 text-[13px] font-semibold transition-colors',
                            FOCUS,
                            emergencyMode
                                ? 'border-red-700 bg-red-700 text-white hover:bg-red-800'
                                : 'border-white/15 bg-transparent text-[#D6D3D1] hover:border-white/40 hover:text-white'
                        )}
                    >
                        {emergencyMode
                            ? <AlertTriangle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                            : <WifiOff className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                        }
                        <span className="truncate">{emergencyMode ? 'Emergency Active' : 'Emergency Mode'}</span>
                        {emergencyMode && <span className="ml-auto h-2 w-2 flex-shrink-0 animate-pulse bg-white" aria-hidden="true" />}
                    </button>
                </div>
            )}

            {/* User / Logout */}
            <div className="flex-shrink-0 border-t border-[#292524] p-2">
                <button
                    type="button"
                    onClick={() => setIsProfileModalOpen(true)}
                    className={cn('flex min-h-11 w-full items-center gap-2.5 rounded-md p-2 text-left transition-colors hover:bg-white/5', FOCUS)}
                >
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/10">
                        <UserCircle className="h-5 w-5 text-[#D6D3D1]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{user?.name ?? ' '}</p>
                        <p className="truncate text-xs text-[#A8A29E]">{user?.role ? roleName(user.role) : ''}</p>
                    </div>
                </button>
            </div>

            {isProfileModalOpen && (
                <UserProfileModal
                    user={user}
                    onClose={() => setIsProfileModalOpen(false)}
                    onLogout={logout}
                />
            )}
        </div>
    );
}
