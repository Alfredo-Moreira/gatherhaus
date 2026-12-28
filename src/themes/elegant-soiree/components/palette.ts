import type { KnobValues } from '@/invite-kit';
import type manifest from '../manifest';

export type Knobs = KnobValues<typeof manifest.knobs>;

/** Envelope paper, its two shades for the folds, the ink used on the letter, the wax. */
export const ENVELOPES = {
  ivory: { paper: '#efe6d4', shade: '#e3d8c2', deep: '#d4c6ab', ink: '#2b2118', wax: '#8e1b22' },
  sage: { paper: '#a9b79c', shade: '#9aaa8d', deep: '#89997c', ink: '#22332a', wax: '#7a1d2a' },
  midnight: { paper: '#232d4a', shade: '#1c2540', deep: '#151c33', ink: '#1b2338', wax: '#9b2230' },
  burgundy: { paper: '#6e2130', shade: '#601c2a', deep: '#501723', ink: '#3d1219', wax: '#2d4a38' },
} as const;

export const FOILS = {
  gold: ['#a8792a', '#e9c873', '#fff2c6', '#c99a3e', '#8f6420'],
  silver: ['#7d848b', '#c9ced3', '#ffffff', '#a7adb3', '#6c7278'],
  'rose-gold': ['#9c5747', '#d99a86', '#ffe3d7', '#c07a66', '#874636'],
} as const;

/** CSS variables the theme's stylesheet reads. */
export function themeVars(knobs: Knobs): Record<string, string> {
  const envelope = ENVELOPES[knobs.envelopeColor];
  const [a, b, c, d, e] = FOILS[knobs.foil];
  return {
    '--es-envelope': envelope.paper,
    '--es-envelope-shade': envelope.shade,
    '--es-envelope-deep': envelope.deep,
    '--es-ink': envelope.ink,
    '--es-wax': envelope.wax,
    '--es-foil': `linear-gradient(110deg, ${a} 0%, ${b} 28%, ${c} 44%, ${d} 62%, ${e} 100%)`,
    '--es-foil-solid': d,
  };
}
