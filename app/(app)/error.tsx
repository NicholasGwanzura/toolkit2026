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
      <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-yellow-400" />
      <h2 className="mb-2 text-lg font-semibold text-gray-900">Something went wrong</h2>
      <p className="mb-6 text-sm text-gray-500">This page hit an unexpected problem. You can try again or go back to your dashboard.</p>
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => retry()}
          className="bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-gray-800"
        >
          Try again
        </button>
        <Link
          href="/dashboard"
          className="border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-50"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
