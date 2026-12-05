import type { Metadata, Viewport } from 'next';
import { Jost } from 'next/font/google';
import './globals.css';

// One family: a Futura-lineage geometric, a nod to the "haus". docs/design/brand.md
const jost = Jost({ variable: '--font-jost', subsets: ['latin'] });

export const metadata: Metadata = {
  title: { default: 'gatherhaus', template: '%s · gatherhaus' },
  description: 'Invitations and RSVPs for gatherings at our house.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#14132a',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${jost.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
