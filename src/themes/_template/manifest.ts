import { defineTheme, knob } from '@/invite-kit/theme';

// Scaffold copied by /new-theme. Rename the slug, fill in the brief's palette and knobs.
export default defineTheme({
  slug: 'template',
  name: 'Template',
  description:
    'One sentence a host would understand: what guests see and the moment they remember.',
  occasions: ['dinner'],
  status: 'draft',
  version: 1,
  palette: { bg: '#111111', fg: '#f5f5f5', accent: '#e0b050', muted: '#a3a3a3' },
  knobs: {
    accentColor: knob.color({ label: 'Accent color', default: '#e0b050' }),
    intro: knob.toggle({ label: 'Play the opening', default: true }),
  },
  audio: null,
  coverPhoto: 'unused',
  sample: {
    title: 'Saturday Supper',
    hostLine: 'Hosted by Ana & Miguel',
    description: 'A long table and good company.\n\nBring **nothing** but an appetite.',
  },
});
