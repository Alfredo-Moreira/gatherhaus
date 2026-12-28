import { Caveat, Instrument_Sans, Young_Serif } from 'next/font/google';

// preload: false on every theme font. All themes' fonts are reachable from the invite route, and
// preloading would make each guest download every theme's fonts instead of just their own.

/** Warm, friendly serif for titles. */
export const display = Young_Serif({
  subsets: ['latin'],
  weight: '400',
  variable: '--bs-display',
  display: 'swap',
  preload: false,
});

/** Hand-written notes in the margins. Accents only. */
export const hand = Caveat({
  subsets: ['latin'],
  variable: '--bs-hand',
  display: 'swap',
  preload: false,
});

export const body = Instrument_Sans({
  subsets: ['latin'],
  variable: '--bs-body',
  display: 'swap',
  preload: false,
});
