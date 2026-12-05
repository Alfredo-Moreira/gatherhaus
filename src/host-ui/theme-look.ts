/**
 * How a theme shows up inside the host app: its name and the color its window glows. Until the
 * theme registry exists (M2), the four starter themes are listed here; then this reads manifests.
 */
const LOOKS: Record<string, { name: string; accent: string }> = {
  'holiday-glow': { name: 'Holiday Glow', accent: '#f0b44c' },
  'birthday-bash': { name: 'Birthday Bash', accent: '#ff6aa9' },
  'elegant-soiree': { name: 'Elegant Soirée', accent: '#d9c08a' },
  'backyard-summer': { name: 'Backyard Summer', accent: '#ff8a4c' },
};

const HEX = /^#[0-9a-f]{6}$/i;

export function themeLook(slug: string, knobs: Record<string, unknown> = {}) {
  const look = LOOKS[slug] ?? {
    name: slug.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase()),
    accent: '#a9a5c6',
  };
  const accent =
    typeof knobs.accentColor === 'string' && HEX.test(knobs.accentColor)
      ? knobs.accentColor
      : look.accent;
  return { name: look.name, accent };
}
