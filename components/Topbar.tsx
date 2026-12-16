
"use client";

import { useAuth } from '../lib/auth';
import { usePWA } from '../lib/pwa';
import { usePathname } from 'next/navigation';

export default function Topbar() {
  const { logout, user } = useAuth();
  const { isOnline } = usePWA();
  const pathname = usePathname();

  const getTitle = () => {
    const segment = pathname.split('/').pop();
    if (!segment || segment === 'dashboard') return 'Overview';
    return segment.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
  };

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-[#E5E0DB] py-4 px-6 md:px-10 sticky top-0 z-40 flex justify-between items-center h-20">
      <div>
        <h2 className="text-xl font-black text-[#44403C] tracking-tight">{getTitle()}</h2>
      </div>

      <div className="flex items-center gap-4 md:gap-6">
        {/* Network status; queued field logs sync from the Field Toolkit. */}
        <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-[#78716C]" title={isOnline ? 'Connected to the internet' : 'Offline. Field logs will sync when you reconnect.'}>
          <span className={`h-2 w-2 rounded-full ${isOnline ? 'bg-[#7A6A54]' : 'bg-amber-500'}`} aria-hidden="true" />
          {isOnline ? 'Online' : 'Offline'}
          <div className="h-4 w-px bg-[#E5E0DB]"></div>
        </div>

        {/* User Actions */}
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-[#44403C] leading-none">{user?.name}</p>
            <p className="text-[10px] text-[#78716C] font-bold tracking-tighter">{user?.region}</p>
          </div>
          <button 
            onClick={logout}
            className="p-2.5 bg-[#F5F5F4] text-[#78716C] rounded-xl hover:bg-[#E7E5E4] hover:text-[#44403C] transition-all"
            title="Logout"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
          </button>
        </div>
      </div>
    </header>
  );
}
