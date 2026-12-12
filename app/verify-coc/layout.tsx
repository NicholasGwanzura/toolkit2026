import type { Metadata } from 'next';

// Same header and footer as the rest of the public site.
export { default } from '../(marketing)/layout';

export const metadata: Metadata = {
  title: 'Verify a Certificate of Conformity',
  description:
    'Confirm that a HEVACRAZ and National Ozone Unit installation Certificate of Conformity is genuine and was approved at the time of review.',
  robots: { index: false, follow: false },
};
