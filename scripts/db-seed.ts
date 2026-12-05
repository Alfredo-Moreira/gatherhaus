/**
 * Mock data for local development. Runs inside the dev container (make seed / make reset).
 *
 *   pnpm db:seed              seed an empty database (fails if it has data)
 *   pnpm db:seed --if-empty   seed only if empty (the dev container runs this at start)
 *   pnpm db:seed --reset      drop everything, migrate, seed
 *
 * Refuses unless DEV_LOGIN=true, PUBLIC_ORIGIN is localhost and the database is local.
 */
import { parseArgs } from 'node:util';
import { closeDb } from '@/server/db/client';
import { runMigrations } from '@/server/db/migrations';
import { buildSeed } from '@/server/dev/seed-data';
import {
  applySeed,
  assertLocalDevDatabase,
  devInviteLinks,
  devOpenLinks,
  hasData,
  resetDatabase,
} from '@/server/dev/seed';
import { env } from '@/server/env';

const { values } = parseArgs({
  options: { reset: { type: 'boolean' }, 'if-empty': { type: 'boolean' } },
});

async function main() {
  assertLocalDevDatabase();
  const settings = env();

  if (values.reset) {
    console.info('==> Resetting the dev database');
    await resetDatabase();
  }
  await runMigrations();

  if (await hasData()) {
    if (values['if-empty']) {
      console.info('==> Dev database already has data; not seeding (make reset to start over)');
      return;
    }
    throw new Error('The database already has data. Use --reset to start over.');
  }

  await applySeed(buildSeed({ now: new Date(), hostEmails: settings.HOST_EMAILS }));
  const invites = await devInviteLinks();
  const open = await devOpenLinks();

  console.info(`==> Seeded mock data. Hosts: ${settings.HOST_EMAILS.join(', ')}`);
  console.info(`    Dev tools and every invite link: ${settings.PUBLIC_ORIGIN}/dev`);
  for (const link of invites) {
    console.info(`    ${link.state.padEnd(22)} ${link.eventTitle} · ${link.guest}  ${link.path}`);
  }
  for (const link of open)
    console.info(`    ${'open link'.padEnd(22)} ${link.eventTitle}  ${link.path}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
