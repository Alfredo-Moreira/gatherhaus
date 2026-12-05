import { runMigrations } from './db/migrations';
import { env } from './env';

/**
 * Server start: refuse to boot on invalid settings, then bring the schema up to date.
 * Next.js only logs a failing instrumentation hook and keeps serving, so exit explicitly:
 * a container that is "up" but answers every request with a 500 is worse than one that stops.
 */
export async function boot(): Promise<void> {
  try {
    const settings = env();
    await runMigrations();
    console.info(
      `[gatherhaus] ready: origin=${settings.PUBLIC_ORIGIN} version=${process.env.APP_VERSION ?? 'dev'}`,
    );
  } catch (error) {
    console.error(
      '[gatherhaus] refusing to start:',
      error instanceof Error ? error.message : error,
    );
    process.exit(1);
  }
}
