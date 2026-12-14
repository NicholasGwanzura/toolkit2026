'use client';

import { useState } from 'react';
import { logout, useAuth } from '@/lib/auth';
import { UserProfileModal } from '@/components/UserProfileModal';
import { roleName } from '@/components/layout/sidebar-nav';
import { useClientSession } from '@/lib/useClientSession';
import { Menu, LogOut, User, ChevronDown } from 'lucide-react';
import { NotificationBell } from '@/components/layout/NotificationBell';

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]';

export function Topbar({ onMenuClick, title }: { onMenuClick: () => void; title?: string }) {
    const session = useClientSession();
    const [showUserMenu, setShowUserMenu] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const { user } = useAuth();

    return (
        <>
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E7E5E4] flex items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-4">
                <button
                    type="button"
                    onClick={onMenuClick}
                    className={`flex h-11 w-11 items-center justify-center rounded-md text-[#57534E] transition-colors hover:bg-[#F5F5F4] hover:text-[#1C1917] lg:hidden ${RING}`}
                    aria-label="Open menu"
                >
                    <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
                {title && (
                    <p className="text-sm font-semibold text-[#1C1917]">{title}</p>
                )}
            </div>

            <div className="flex items-center gap-2">
                {session && <NotificationBell />}

                {session && (
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setShowUserMenu(!showUserMenu)}
                            aria-expanded={showUserMenu}
                            aria-haspopup="menu"
                            aria-label={`Account menu for ${session.name}`}
                            className={`flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F5F5F4] ${RING}`}
                        >
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E7E5E4] text-xs font-semibold text-[#44403C]" aria-hidden="true">
                                {session.name.charAt(0).toUpperCase()}
                            </span>
                            <span className="hidden text-left leading-tight md:block">
                                <span className="block">{session.name.split(' ')[0]}</span>
                                <span className="block text-xs font-normal text-[#78716C]">{roleName(session.role)}</span>
                            </span>
                            <ChevronDown className="h-3.5 w-3.5 text-[#78716C]" aria-hidden="true" />
                        </button>

                        {showUserMenu && (
                            <>
                                <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setShowUserMenu(false)}
                                />
                                <div className="absolute right-0 mt-1 w-56 rounded-lg bg-white border border-[#E7E5E4] shadow-sm py-1 z-50">
                                    <div className="px-4 py-3 border-b border-[#E7E5E4]">
                                        <p className="text-sm font-semibold text-[#1C1917]">{session.name}</p>
                                        <p className="text-xs text-[#78716C]">{session.email}</p>
                                        <p className="mt-0.5 text-xs text-[#78716C]">{roleName(session.role)}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setShowUserMenu(false); setShowProfile(true); }}
                                        className="w-full flex min-h-11 items-center gap-3 px-4 py-2.5 text-sm text-[#44403C] hover:bg-[#F5F5F4] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309]">
                                        <User className="h-4 w-4" aria-hidden="true" />
                                        My Profile
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => logout()}
                                        className="w-full flex min-h-11 items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#B45309] px-4 py-2.5 text-sm text-[#78716C] hover:bg-[#F5F5F4] hover:text-[#1C1917] transition-colors"
                                    >
                                        <LogOut className="h-4 w-4" aria-hidden="true" />
                                        Sign Out
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </header>
        {showProfile && user && (
            <UserProfileModal user={user} onClose={() => setShowProfile(false)} onLogout={logout} />
        )}
        </>
    );
}
