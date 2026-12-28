import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIXTURE_ADDRESS, FIXTURES, fixtureView } from './_fixtures';
import { themes } from './registry';

const dir = path.dirname(new URL(import.meta.url).pathname);
const folders = readdirSync(dir).filter(
  (name) => !name.startsWith('_') && statSync(path.join(dir, name)).isDirectory(),
);

describe('theme registry', () => {
  it('registers every theme folder, under its own slug', () => {
    expect(Object.keys(themes).sort()).toEqual(folders.sort());
    for (const [slug, theme] of Object.entries(themes)) expect(theme.slug).toBe(slug);
  });

  it('lazy-loads an Experience for every theme', async () => {
    const source = (await import('node:fs')).readFileSync(
      path.join(dir, 'experiences.tsx'),
      'utf8',
    );
    for (const slug of folders)
      expect(source).toContain(`'${slug}': lazy(() => import('./${slug}/Experience'))`);
  });

  it.each(Object.values(themes))(
    '$slug: knob defaults and preview knobs pass their own schemas',
    (theme) => {
      for (const [key, spec] of Object.entries(theme.knobs)) {
        expect(spec.schema.safeParse(spec.default).success, key).toBe(true);
        const sample = (theme.sample.knobs as Record<string, unknown> | undefined)?.[key];
        if (sample !== undefined)
          expect(spec.schema.safeParse(sample).success, `sample ${key}`).toBe(true);
      }
      expect(theme.palette.accent).toMatch(/^#[0-9a-f]{6}$/i);
    },
  );

  it.each(Object.values(themes))(
    '$slug: every fixture builds, and open links hide the address',
    (theme) => {
      for (const name of FIXTURES) {
        const view = fixtureView(name, theme);
        const hidden = name === 'open-link';
        expect(JSON.stringify(view).includes(FIXTURE_ADDRESS), name).toBe(!hidden);
      }
    },
  );
});
