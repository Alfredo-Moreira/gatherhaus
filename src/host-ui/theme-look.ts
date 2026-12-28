import { getTheme } from '@/themes/registry';

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * How a theme shows up inside the host app: its name and the color its window glows (the manifest's
 * accent, or the event's `accentColor` knob).
 */
export function themeLook(slug: string, knobs: Record<string, unknown> = {}) {
  const theme = getTheme(slug);
  const name = theme?.name ?? slug.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  const accent =
    typeof knobs.accentColor === 'string' && HEX.test(knobs.accentColor)
      ? knobs.accentColor
      : (theme?.palette.accent ?? '#a9a5c6');
  return { name, accent };
}
