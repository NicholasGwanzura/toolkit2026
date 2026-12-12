import localFont from 'next/font/local';

// Public Sans (SIL Open Font License 1.1, see ./public-sans/LICENSE.txt), self-hosted variable font.
export const publicSans = localFont({
  src: [
    { path: './public-sans/public-sans-latin-wght-normal.woff2', weight: '100 900', style: 'normal' },
    { path: './public-sans/public-sans-latin-wght-italic.woff2', weight: '100 900', style: 'italic' },
  ],
  variable: '--font-public-sans',
  display: 'swap',
});
