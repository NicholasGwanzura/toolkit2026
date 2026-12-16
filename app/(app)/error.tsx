'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto max-w-md py-16 text-center">
      <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-[#B45309]" />
      <h2 className="mb-2 text-lg font-semibold text-[#1C1917]">Something Went Wrong</h2>
      <p className="mb-6 text-sm text-[#78716C]">This page hit an unexpected problem. You can try again or go back to your dashboard.</p>
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => retry()}
          className="bg-[#1C1917] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#44403C]"
        >
          Try Again
        </button>
        <Link
          href="/dashboard"
          className="border border-[#D6D3D1] bg-white px-4 py-2 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F7F4EF]"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
