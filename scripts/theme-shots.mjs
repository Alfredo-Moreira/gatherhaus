// Screenshots of a theme's preview states, for reviewing theme work (/new-theme step 6-7).
// Runs in the playwright container: `make theme-shots theme=<slug> [states=a,b] [motion=1]`.
//
//   default   reduced motion, full-page shot of each state at phone size (and desktop for `fresh`)
//   motion=1  real motion: frames of the intro at fixed times, then the settled page
//   --scroll  (with --motion) the viewport at points down the page, for scroll-driven themes
//
// Output: test-results/themes/<slug>/. Console errors fail the run.
import { mkdir, readFile } from 'node:fs/promises';
import { chromium, devices } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const [slug, statesArg = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const motion = process.argv.includes('--motion');
const knobsArg = process.argv.find((a) => a.startsWith('--knobs='))?.slice('--knobs='.length);
const frames = (
  process.argv.find((a) => a.startsWith('--frames='))?.slice(9) ?? '300,1200,2200,3400,4600'
)
  .split(',')
  .map(Number);
if (!slug) {
  console.error(
    'usage: theme-shots.mjs <slug> [state,state] [--motion] [--frames=ms,ms] [--knobs=base64]',
  );
  process.exit(2);
}
const states = statesArg
  ? statesArg.split(',')
  : [
      'fresh',
      'confirmed-yes',
      'confirmed-no',
      'editing',
      'deadline-passed',
      'cancelled',
      'over',
      'open-link',
      'open-joined',
      'guest-list',
      'long-text',
    ];

const out = `test-results/themes/${slug}`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
const problems = [];
const sizes = { phone: devices['Pixel 7'], desktop: { viewport: { width: 1440, height: 900 } } };

const stateShots = [];
for (const [size, options] of Object.entries(sizes)) {
  const context = await browser.newContext({
    ...options,
    reducedMotion: motion ? 'no-preference' : 'reduce',
  });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`${size} console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`${size} page error: ${e.message}`));
  // Sign in once (the dev login bypass), so the timing below measures the theme only.
  await page.goto(`${base}/host`, { waitUntil: 'networkidle' });

  for (const state of states) {
    if (size === 'desktop' && state !== 'fresh' && !motion) continue;
    const query = new URLSearchParams({ state, chrome: '0' });
    if (knobsArg) query.set('knobs', knobsArg);
    const url = `${base}/themes/${slug}/preview?${query}`;
    const name = `${state}${knobsArg ? '-knobs' : ''}-${size}`;
    if (motion) {
      const started = Date.now();
      await page.goto(url, { waitUntil: 'commit' });
      const shots = [];
      for (const at of frames) {
        const wait = at - (Date.now() - started);
        if (wait > 0) await page.waitForTimeout(wait);
        // caret: 'initial' keeps Playwright from restyling inputs before hydration (a false mismatch).
        const file = `${out}/${name}-t${at}.png`;
        await page.screenshot({ path: file, caret: 'initial' });
        shots.push({ file, label: `${at} ms` });
      }
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${out}/${name}-settled.png`, fullPage: true });
      await contactSheet(shots, `${out}/${name}-intro-sheet.png`);
      if (process.argv.includes('--scroll')) {
        // Scroll-driven themes: the viewport at points down the page.
        const scrolls = [];
        for (const at of [0, 0.25, 0.5, 0.75, 0.9, 1]) {
          await page.evaluate(
            (f) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f),
            at,
          );
          await page.waitForTimeout(1300);
          const file = `${out}/${name}-scroll${Math.round(at * 100)}.png`;
          await page.screenshot({ path: file });
          scrolls.push({ file, label: `${Math.round(at * 100)}% down` });
        }
        await contactSheet(scrolls, `${out}/${name}-scroll-sheet.png`);
      }
    } else {
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
      if (size === 'phone') stateShots.push({ file: `${out}/${name}.png`, label: state });
    }
    console.info(`${size.padEnd(8)} ${state}`);
  }
  await context.close();
}
if (stateShots.length > 1) await contactSheet(stateShots, `${out}/states-sheet.png`, 'start');
await browser.close();

/** The intro frames side by side in one image, for reviewing the timeline at a glance. */
async function contactSheet(shots, file, align = 'stretch') {
  const sheet = await browser.newPage({ viewport: { width: 1600, height: 400 } });
  const cells = await Promise.all(
    shots.map(async ({ file: f, label }) => {
      const data = (await readFile(f)).toString('base64');
      return `<figure><img src="data:image/png;base64,${data}"><figcaption>${label}</figcaption></figure>`;
    }),
  );
  await sheet.setContent(
    `<style>body{margin:0;background:#222;color:#ddd;font:14px system-ui;display:flex;gap:8px;padding:8px;align-items:${align}}` +
      `figure{margin:0;flex:1;min-width:0}img{width:100%;display:block;border-radius:4px}figcaption{padding:4px 0;text-align:center}</style>` +
      cells.join(''),
  );
  await sheet.waitForLoadState('load');
  await sheet.screenshot({ path: file, fullPage: true });
  await sheet.close();
}

if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exitCode = 1;
}
