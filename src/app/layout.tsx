import type { Metadata, Viewport } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import './globals.css';

const sans = Inter({ variable: '--font-sans-face', subsets: ['latin'] });
const display = Fraunces({ variable: '--font-display-face', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'gatherhaus', template: '%s · gatherhaus' },
  description: 'Invitations and RSVPs for gatherings at our house.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f1ea' },
    { media: '(prefers-color-scheme: dark)', color: '#191613' },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
