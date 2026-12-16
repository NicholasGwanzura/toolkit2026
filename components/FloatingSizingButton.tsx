'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calculator } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { matchesPath, routeRuleFor } from '@/lib/route-access';

const SIZING_HREF = '/sizing-tool';

/** Floating shortcut to the Sizing Tool for the roles allowed to open it. Hidden on the tool itself. */
export function FloatingSizingButton() {
  const { user } = useAuth();
  const pathname = usePathname();

  const allowed = user?.role ? routeRuleFor(SIZING_HREF)?.roles.includes(user.role) : false;
  if (!allowed || matchesPath(pathname, SIZING_HREF)) return null;

  return (
    <div className="fixed bottom-3 right-3 z-30 sm:bottom-4 sm:right-4">
      <Link
        href={SIZING_HREF}
        aria-label="Commercial Refrigeration Sizing Tool"
        title="Commercial Refrigeration Sizing Tool"
        className="flex h-12 w-12 items-center justify-center rounded-full border border-[#1C1917] bg-[#1C1917] text-white transition-colors hover:bg-[#44403C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309] focus-visible:ring-offset-2"
      >
        <Calculator className="h-5 w-5" aria-hidden="true" />
      </Link>
    </div>
  );
}
