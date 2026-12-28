import { defineTheme, knob } from '@/invite-kit/theme';

export default defineTheme({
  slug: 'backyard-summer',
  name: 'Backyard Summer',
  description:
    'Scroll from afternoon to dusk over the backyard. At dusk the string lights flicker on and the fireflies come out.',
  occasions: ['bbq', 'garden', 'pool', 'summer'],
  status: 'draft',
  version: 1,
  palette: { bg: '#241b45', fg: '#fff8ec', accent: '#ff8a4c', muted: '#cdbfe6' },
  knobs: {
    accentColor: knob.color({ label: 'Accent color', default: '#ff7a45' }),
    fireflies: knob.toggle({ label: 'Fireflies at dusk', default: true }),
    tagline: knob.text({ label: 'Tagline', max: 60, default: 'Long light, cold drinks' }),
    intro: knob.toggle({ label: 'Play the opening', default: true }),
  },
  audio: null,
  coverPhoto: 'unused',
  sample: {
    title: 'Summer Kickoff BBQ',
    hostLine: 'Hosted by Ana & Miguel',
    description: 'Grill on at 4. Bring a chair and your best lawn-game trash talk.',
  },
});
