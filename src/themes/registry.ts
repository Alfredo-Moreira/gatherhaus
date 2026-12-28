import type { ThemeManifest } from '@/invite-kit/theme';
import backyardSummer from './backyard-summer/manifest';
import birthdayBash from './birthday-bash/manifest';
import elegantSoiree from './elegant-soiree/manifest';
import holidayGlow from './holiday-glow/manifest';

// Every theme, by slug. The Experience components are loaded separately (./experiences.tsx) so
// server code can read manifests without pulling in theme code. registry.test.ts keeps the two,
// and the folders, in step.

export const themes: Record<string, ThemeManifest> = {
  [elegantSoiree.slug]: elegantSoiree,
  [holidayGlow.slug]: holidayGlow,
  [birthdayBash.slug]: birthdayBash,
  [backyardSummer.slug]: backyardSummer,
};

export function getTheme(slug: string): ThemeManifest | undefined {
  return Object.hasOwn(themes, slug) ? themes[slug] : undefined;
}
