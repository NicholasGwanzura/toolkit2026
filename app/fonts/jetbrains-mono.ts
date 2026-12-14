import localFont from 'next/font/local';

// JetBrains Mono (SIL Open Font License 1.1, see ./jetbrains-mono/LICENSE.txt), self-hosted variable font.
// Used through the Tailwind `font-mono` class for metadata: IDs, registration numbers, dates, emails, phones, counts.
export const jetbrainsMono = localFont({
  src: [{ path: './jetbrains-mono/jetbrains-mono-latin-wght-normal.woff2', weight: '100 800', style: 'normal' }],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});
