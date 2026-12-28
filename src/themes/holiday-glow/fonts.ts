import { Figtree, Fraunces } from 'next/font/google';

// preload: false on every theme font. All themes' fonts are reachable from the invite route, and
// preloading would make each guest download every theme's fonts instead of just their own.

/** Soft, characterful display serif (the SOFT and WONK axes are what make it cozy). */
export const display = Fraunces({
  subsets: ['latin'],
  axes: ['SOFT', 'WONK', 'opsz'],
  variable: '--hg-display',
  display: 'swap',
  preload: false,
});

export const body = Figtree({
  subsets: ['latin'],
  variable: '--hg-body',
  display: 'swap',
  preload: false,
});
