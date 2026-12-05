// Phone-size screenshots of key pages, for eyeballing UI changes: `make screenshots` (runs in
// the playwright container against the dev stack). Output: test-results/screenshots/.
// The theme contract suite (M2) takes over theme screenshots; this covers the app shell.
import { mkdir } from 'node:fs/promises';
import { chromium, devices } from '@playwright/test';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const out = 'test-results/screenshots';
const pages = [
  { name: 'sign-in', path: '/sign-in' },
  { name: 'host', path: '/host' }, // the dev login bypass signs in on the way
  { name: 'dev', path: '/dev', fullPage: true },
];

await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Pixel 7'] });
const page = await context.newPage();
const problems = [];
page.on('console', (msg) => msg.type() === 'error' && problems.push(`console: ${msg.text()}`));
page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));

for (const { name, path, fullPage } of pages) {
  const response = await page.goto(base + path, { waitUntil: 'networkidle' });
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: Boolean(fullPage) });
  console.info(`${String(response?.status()).padEnd(4)} ${path.padEnd(10)} -> ${out}/${name}.png`);
}
await browser.close();

if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
