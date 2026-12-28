import { defineTheme, knob } from '@/invite-kit/theme';

export default defineTheme({
  slug: 'holiday-glow',
  name: 'Holiday Glow',
  description:
    'A snow globe with a little lit house inside. Spin it, shake it, then scroll down through the snow.',
  occasions: ['holiday', 'winter', 'dinner', 'new-year'],
  status: 'draft',
  version: 1,
  palette: { bg: '#0a1328', fg: '#fdf6e9', accent: '#f0b44c', muted: '#9fb0cc' },
  knobs: {
    accentColor: knob.color({ label: 'Light color', default: '#f0b44c' }),
    snow: knob.choice({
      label: 'Snowfall',
      options: ['none', 'gentle', 'blizzard'],
      default: 'gentle',
    }),
    tagline: knob.text({ label: 'Tagline', max: 60, default: 'Come in from the cold' }),
    intro: knob.toggle({ label: 'Play the opening', default: true }),
  },
  audio: null,
  coverPhoto: 'unused',
  sample: {
    title: 'Holiday Glow Dinner',
    hostLine: 'Hosted by Ana & Miguel',
    description:
      'A long table, a warm kitchen and too many desserts.\n\nCome as you are. Ugly sweaters **strongly encouraged**.',
  },
});
