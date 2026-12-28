import { defineTheme, knob } from '@/invite-kit/theme';

export default defineTheme({
  slug: 'elegant-soiree',
  name: 'Elegant Soirée',
  description:
    'A sealed envelope by candlelight. Break the wax seal and the letter rises into the invitation.',
  occasions: ['dinner', 'anniversary', 'engagement', 'shower'],
  status: 'draft',
  version: 1,
  palette: { bg: '#120d0a', fg: '#f4ecdd', accent: '#d9c08a', muted: '#a8977c' },
  knobs: {
    envelopeColor: knob.choice({
      label: 'Envelope',
      options: ['ivory', 'sage', 'midnight', 'burgundy'],
      default: 'sage',
    }),
    foil: knob.choice({ label: 'Foil', options: ['gold', 'silver', 'rose-gold'], default: 'gold' }),
    monogram: knob.text({ label: 'Monogram on the seal (1–2 letters)', max: 2, default: 'M' }),
    intro: knob.toggle({ label: 'Play the envelope opening', default: true }),
  },
  audio: null,
  coverPhoto: 'unused',
  sample: {
    title: 'Garden Supper Club',
    hostLine: 'Hosted by Ana & Miguel',
    description:
      'Five courses, candlelight and a very good playlist.\n\nDress: *garden party best*.',
  },
});
