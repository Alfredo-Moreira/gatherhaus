import { Bagel_Fat_One, Fredoka } from 'next/font/google';

// preload: false on every theme font. All themes' fonts are reachable from the invite route, and
// preloading would make each guest download every theme's fonts instead of just their own.

/** Chunky and round: the name in huge bouncing letters, the numbers. */
export const display = Bagel_Fat_One({
  subsets: ['latin'],
  weight: '400',
  variable: '--bb-display',
  display: 'swap',
  preload: false,
});

/** Friendly rounded sans for everything else. */
export const body = Fredoka({
  subsets: ['latin'],
  variable: '--bb-body',
  display: 'swap',
  preload: false,
});
