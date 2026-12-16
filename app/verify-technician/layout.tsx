import type { Metadata } from 'next';

// Same header and footer as the rest of the public site.
export { default } from '../(marketing)/layout';

export const metadata: Metadata = {
  title: 'Find a Certified Technician',
  description:
    'Find a certified refrigeration and air conditioning technician near you by sector, sub-sector, service and area.',
  robots: { index: false, follow: false },
};
