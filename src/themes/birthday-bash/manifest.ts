import { defineTheme, knob } from '@/invite-kit/theme';

/** Each palette: page, text on the page, three party colors (and the text that sits on each), sticker paper. */
export const PALETTES = {
  pop: {
    bg: '#2a36f5',
    ink: '#ffffff',
    a: '#ff4fa3',
    onA: '#1b1f6b',
    b: '#ffd23f',
    onB: '#1b1f6b',
    c: '#3ee0b0',
    onC: '#1b1f6b',
    paper: '#ffffff',
    paperInk: '#1b1f6b',
  },
  pastel: {
    bg: '#ffe4ee',
    ink: '#3b2a5c',
    a: '#ff9ec0',
    onA: '#3b2a5c',
    b: '#ffdb8f',
    onB: '#3b2a5c',
    c: '#a9dcff',
    onC: '#3b2a5c',
    paper: '#ffffff',
    paperInk: '#3b2a5c',
  },
  neon: {
    bg: '#130a26',
    ink: '#ffffff',
    a: '#ff2bd6',
    onA: '#130a26',
    b: '#d4ff2b',
    onB: '#130a26',
    c: '#24f0ff',
    onC: '#130a26',
    paper: '#22134a',
    paperInk: '#ffffff',
  },
} as const;

export default defineTheme({
  slug: 'birthday-bash',
  name: 'Birthday Bash',
  description:
    'Balloons rush up and pop to reveal the name in huge bouncing letters, and the age spins in like a slot machine.',
  occasions: ['birthday', 'milestone'],
  status: 'draft',
  version: 1,
  palette: { bg: '#2a36f5', fg: '#ffffff', accent: '#ff6aa9', muted: '#c9ceff' },
  knobs: {
    palette: knob.choice({ label: 'Colors', options: ['pop', 'pastel', 'neon'], default: 'pop' }),
    honoree: knob.text({ label: 'Birthday person', max: 24, default: '' }),
    age: knob.number({ label: 'Turning (optional)', min: 1, max: 120, default: null }),
    confetti: knob.choice({
      label: 'Confetti',
      options: ['light', 'party', 'absurd'],
      default: 'party',
    }),
    intro: knob.toggle({ label: 'Play the balloon opening', default: true }),
  },
  pageColor: (knobs) => PALETTES[knobs.palette].bg,
  audio: null,
  coverPhoto: 'unused',
  sample: {
    title: 'Bea’s 40th Birthday Bash',
    hostLine: 'Hosted by Tom',
    description: 'Forty looks good on her. Dancing shoes required, gifts optional.',
    knobs: { honoree: 'Bea', age: 40 },
  },
});
