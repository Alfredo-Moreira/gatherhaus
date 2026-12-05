import 'server-only';
import { z } from 'zod';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const emailList = z
  .string()
  .transform((value) =>
    value
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(z.array(z.email()).min(1, 'at least one host email is required'));

const flag = z
  .enum(['true', 'false', '1', '0', ''])
  .default('false')
  .transform((value) => value === 'true' || value === '1');

const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const schema = z
  .object({
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, 'must be a postgresql:// URL'),
    PUBLIC_ORIGIN: z.url().transform((value) => value.replace(/\/+$/, '')),
    HOST_EMAILS: emailList,
    BETTER_AUTH_SECRET: z.string().min(32, 'must be at least 32 characters (openssl rand -hex 32)'),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    // Email + password sign-in for local development and e2e only; refused on a public origin.
    DEV_LOGIN: flag,
    TRUST_PROXY: z.string().default('172.16.0.0/12,192.168.0.0/16,10.0.0.0/8'),
    NTFY_URL: optional,
    NTFY_TOPIC: z.string().default('gatherhaus-rsvps'),
    NTFY_TOKEN: optional,
    TURNSTILE_SITE_KEY: optional,
    TURNSTILE_SECRET_KEY: optional,
    UPLOADS_DIR: z.string().default('./.data/uploads'),
    MIGRATIONS_DIR: z.string().default('./drizzle'),
    RSVP_RATE_LIMIT: z.coerce.number().int().positive().default(20),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  })
  .superRefine((env, ctx) => {
    const isLocal = LOCAL_HOSTS.has(new URL(env.PUBLIC_ORIGIN).hostname);
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });

    if (!isLocal && !env.PUBLIC_ORIGIN.startsWith('https://')) {
      issue('PUBLIC_ORIGIN', 'must be https:// unless it is localhost');
    }
    if (env.DEV_LOGIN && !isLocal) {
      issue('DEV_LOGIN', 'is only allowed when PUBLIC_ORIGIN is localhost');
    }
    if (!env.DEV_LOGIN && !(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)) {
      issue('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required');
    }
    if (!isLocal) {
      for (const key of [
        'NTFY_URL',
        'NTFY_TOKEN',
        'TURNSTILE_SITE_KEY',
        'TURNSTILE_SECRET_KEY',
      ] as const) {
        if (!env[key]) issue(key, 'is required on a public origin');
      }
    }
  });

export type Env = z.output<typeof schema> & { isLocal: boolean };

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  ${i.path.join('.') || '(env)'}: ${i.message}`);
    throw new Error(`Invalid environment:\n${lines.join('\n')}`);
  }
  return {
    ...result.data,
    isLocal: LOCAL_HOSTS.has(new URL(result.data.PUBLIC_ORIGIN).hostname),
  };
}

let cached: Env | undefined;

/**
 * Validated settings. Parsed on first use rather than at import so `next build` works without
 * secrets; instrumentation.ts calls it at boot, so a bad setting still stops the server early.
 */
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
