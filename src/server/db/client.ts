import 'server-only';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '../env';
import * as schema from './schema';

export type Db = NodePgDatabase<typeof schema>;

// One pool per server process; kept on globalThis so dev hot reloads don't leak connections.
const globalForDb = globalThis as unknown as { gatherhausPool?: Pool; gatherhausDb?: Db };

export function db(): Db {
  if (!globalForDb.gatherhausDb) {
    globalForDb.gatherhausPool = new Pool({
      connectionString: env().DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
    globalForDb.gatherhausDb = drizzle(globalForDb.gatherhausPool, { schema });
  }
  return globalForDb.gatherhausDb;
}

/** For scripts: let the process exit. */
export async function closeDb(): Promise<void> {
  await globalForDb.gatherhausPool?.end();
  globalForDb.gatherhausPool = undefined;
  globalForDb.gatherhausDb = undefined;
}

export { schema };
