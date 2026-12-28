import { Bodoni_Moda, EB_Garamond, Pinyon_Script } from 'next/font/google';

// preload: false on every theme font. All themes' fonts are reachable from the invite route, and
// preloading would make each guest download every theme's fonts instead of just their own.

/** Titles and numerals: a high-contrast Didone, like an engraved card. */
export const display = Bodoni_Moda({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--es-display',
  display: 'swap',
  preload: false,
});

/** Details and the reply card. */
export const text = EB_Garamond({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--es-text',
  display: 'swap',
  preload: false,
});

/** Script, for small accents only: the greeting, "See you there", the guest's name. */
export const script = Pinyon_Script({
  subsets: ['latin'],
  weight: '400',
  variable: '--es-script',
  display: 'swap',
  preload: false,
});
