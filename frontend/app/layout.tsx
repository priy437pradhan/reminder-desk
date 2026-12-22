import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './globals.css';

export const metadata: Metadata = {
  title: 'Reminder desk',
  description: 'Meetings, payments, bills, clients and property follow-ups',
  icons: {
    icon: [{ url: '/icon-192.png', type: 'image/png', sizes: '192x192' }, { url: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' }],
    apple: { url: '/icon-180.png', sizes: '180x180' },
  },
  appleWebApp: { capable: true, title: 'Reminder desk', statusBarStyle: 'default' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#15171c' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
