// Screenshots of key pages, for eyeballing UI changes: `make screenshots` (runs in the playwright
// container against the dev stack). Output: test-results/screenshots/.
// The theme contract suite (M2) takes over theme screenshots; this covers the app shell.
import { mkdir } from 'node:fs/promises';
import { chromium, devices } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const out = 'test-results/screenshots';
const viewports = {
  phone: devices['Pixel 7'],
  desktop: { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 },
};
const pages = [
  { name: 'sign-in', path: '/sign-in', on: ['phone'] },
  { name: 'host', path: '/host', on: ['phone', 'desktop'], fullPage: true }, // the dev login bypass signs in on the way
  // The next gathering's page, reached the way a host would: by tapping the hero window.
  {
    name: 'event',
    from: '/host',
    click: 'section[aria-label^="Next gathering"] a',
    on: ['phone', 'desktop'],
    fullPage: true,
  },
  { name: 'dev', path: '/dev', on: ['phone'], fullPage: true },
];

await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const problems = [];

for (const [size, options] of Object.entries(viewports)) {
  const context = await browser.newContext({ ...options, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on(
    'console',
    (msg) => msg.type() === 'error' && problems.push(`${size} console: ${msg.text()}`),
  );
  page.on('pageerror', (error) => problems.push(`${size} page error: ${error.message}`));

  for (const shot of pages.filter((p) => p.on.includes(size))) {
    let response = await page.goto(base + (shot.path ?? shot.from), { waitUntil: 'networkidle' });
    if (shot.click) {
      await page.click(shot.click);
      await page.waitForURL('**/host/events/**');
      // The previous route stays mounted but hidden (React <Activity>), so wait for the visible one.
      await page.locator('main:visible h1').waitFor();
      await page.waitForLoadState('networkidle');
      response = null;
    }
    const file = `${out}/${shot.name}-${size}.png`;
    await page.screenshot({ path: file, fullPage: Boolean(shot.fullPage) });
    const path = new URL(page.url()).pathname;
    console.info(`${String(response?.status() ?? 'nav').padEnd(4)} ${path.padEnd(52)} -> ${file}`);
  }
  await context.close();
}
await browser.close();

if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
