'use client';

import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';

// Each theme's Experience in its own chunk: a guest only downloads the theme their invite uses.
// Keep in step with registry.ts (registry.test.ts checks).

export const experiences: Record<string, LazyExoticComponent<ComponentType>> = {
  'elegant-soiree': lazy(() => import('./elegant-soiree/Experience')),
  'holiday-glow': lazy(() => import('./holiday-glow/Experience')),
  'birthday-bash': lazy(() => import('./birthday-bash/Experience')),
  'backyard-summer': lazy(() => import('./backyard-summer/Experience')),
};

export function ThemeExperience({ slug }: { slug: string }) {
  const Experience = Object.hasOwn(experiences, slug) ? experiences[slug] : undefined;
  if (!Experience) return null;
  return (
    <Suspense fallback={null}>
      <Experience />
    </Suspense>
  );
}
