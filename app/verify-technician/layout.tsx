import type { Metadata } from 'next';

// Same header and footer as the rest of the public site.
export { default } from '../(marketing)/layout';

export const metadata: Metadata = {
  title: 'Verify a Technician or Certificate',
  description:
    'Check that a refrigeration and air conditioning technician is registered with HEVACRAZ and the National Ozone Unit, or verify a training certificate by its number and token.',
  robots: { index: false, follow: false },
};
