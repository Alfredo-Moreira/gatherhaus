import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { env } from '../env';
import { db } from './client';

/** Forward-only, idempotent. Runs at server start (instrumentation.ts). */
export async function runMigrations(): Promise<void> {
  await migrate(db(), { migrationsFolder: path.resolve(env().MIGRATIONS_DIR) });
}

/** True when every migration shipped with this build has been applied. */
export async function migrationsApplied(): Promise<boolean> {
  const journalPath = path.resolve(env().MIGRATIONS_DIR, 'meta', '_journal.json');
  const journal = JSON.parse(await readFile(journalPath, 'utf8')) as { entries: unknown[] };
  const result = await db().execute<{ count: string }>(
    sql`select count(*)::text as count from drizzle.__drizzle_migrations`,
  );
  return Number(result.rows[0]?.count ?? 0) >= journal.entries.length;
}
