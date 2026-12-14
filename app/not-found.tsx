import Link from 'next/link';
import { SiteNav } from '@/components/marketing/SiteNav';

export default function NotFound() {
  return (
    <>
      <SiteNav />
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-bold text-[#1C1917]">Page Not Found</h1>
        <p className="text-sm leading-6 text-[#57534E]">That page does not exist, or you may not have access to it.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-lg bg-[#1C1917] px-5 py-2 text-sm font-semibold text-white hover:bg-[#44403C]">Go to Home Page</Link>
          <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-lg border border-[#D6D3D1] px-5 py-2 text-sm font-semibold text-[#1C1917] hover:bg-[#FAFAF9]">Go to Dashboard</Link>
        </div>
      </main>
    </>
  );
}
