import { Suspense } from 'react';
import { VerifyEmailClient } from './VerifyEmailClient';

export const metadata = { title: 'Confirm Your Email | HEVACRAZ' };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailClient />
    </Suspense>
  );
}
