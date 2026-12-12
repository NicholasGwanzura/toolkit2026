import { Lock } from 'lucide-react';
import { ButtonLink } from '@/components/marketing/Button';

export function SignupClosedNotice({ title, accent = '#1C1917', message }: { title: string; accent?: string; message?: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAFAF9] px-4 py-24">
      <div className="w-full max-w-md rounded-lg border border-[#E5E0DB] bg-white p-8 text-center">
        <div className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: `${accent}14` }}>
          <Lock className="h-5 w-5" style={{ color: accent }} />
        </div>
        <h1 className="text-xl font-bold text-[#1C1917]">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          {message ?? 'Self-service registration for this role is not open right now. Contact HEVACRAZ and we will help you get set up.'}
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <ButtonLink href="/contact">
            Contact HEVACRAZ
          </ButtonLink>
          <ButtonLink href="/join" variant="secondary">
            Back to Join Options
          </ButtonLink>
        </div>
      </div>
    </main>
  );
}
