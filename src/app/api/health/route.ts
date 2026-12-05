import { sql } from 'drizzle-orm';
import { connection } from 'next/server';
import { db } from '@/server/db/client';
import { migrationsApplied } from '@/server/db/migrations';

/** Database reachable and migrations applied (Docker HEALTHCHECK, home-lab dashboard). */
export async function GET() {
  await connection();
  const version = process.env.APP_VERSION ?? 'dev';
  try {
    await db().execute(sql`select 1`);
    const migrated = await migrationsApplied();
    return Response.json(
      {
        status: migrated ? 'ok' : 'degraded',
        db: 'ok',
        migrations: migrated ? 'ok' : 'pending',
        version,
      },
      { status: migrated ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return Response.json(
      { status: 'error', db: 'unreachable', version },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
