import 'server-only';
import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { testUtils } from 'better-auth/plugins';
import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { env } from '../env';
import { isHostEmail } from './allowlist';

/** Settings shared by the real auth instance and the local-only dev instance. */
function baseOptions() {
  const settings = env();
  const notAHost = () =>
    new APIError('FORBIDDEN', { message: 'This Google account is not a gatherhaus host.' });

  return {
    appName: 'gatherhaus',
    baseURL: settings.PUBLIC_ORIGIN,
    secret: settings.BETTER_AUTH_SECRET,
    trustedOrigins: [settings.PUBLIC_ORIGIN],
    database: drizzleAdapter(db(), { provider: 'pg', schema }),
    socialProviders:
      settings.GOOGLE_CLIENT_ID && settings.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: settings.GOOGLE_CLIENT_ID,
              clientSecret: settings.GOOGLE_CLIENT_SECRET,
              prompt: 'select_account',
            },
          }
        : {},
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    advanced: {
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'] },
    },
    databaseHooks: {
      // Never create an account for someone outside HOST_EMAILS...
      user: {
        create: {
          before: async (user) => {
            if (!isHostEmail(user.email, settings.HOST_EMAILS)) throw notAHost();
          },
        },
      },
      // ...and stop existing accounts signing in once they are removed from it.
      session: {
        create: {
          before: async (session) => {
            const [owner] = await db()
              .select({ email: schema.user.email })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId));
            if (!isHostEmail(owner?.email, settings.HOST_EMAILS)) throw notAHost();
          },
        },
      },
    },
  } satisfies BetterAuthOptions;
}

const createAuth = () => betterAuth({ ...baseOptions(), plugins: [nextCookies()] });

/**
 * Same database, secret and hooks, plus Better Auth's testUtils (session minting without a
 * password). Only /dev/sign-in uses it, and only when DEV_LOGIN is on, which env.ts refuses
 * on any non-localhost origin. It registers no HTTP routes.
 */
const createDevAuth = () => betterAuth({ ...baseOptions(), plugins: [testUtils()] });

type Auth = ReturnType<typeof createAuth>;
type DevAuth = ReturnType<typeof createDevAuth>;
const globalForAuth = globalThis as unknown as {
  gatherhausAuth?: Auth;
  gatherhausDevAuth?: DevAuth;
};

export function auth(): Auth {
  globalForAuth.gatherhausAuth ??= createAuth();
  return globalForAuth.gatherhausAuth;
}

export function devAuth(): DevAuth {
  if (!env().DEV_LOGIN) throw new Error('devAuth() requires DEV_LOGIN');
  globalForAuth.gatherhausDevAuth ??= createDevAuth();
  return globalForAuth.gatherhausDevAuth;
}
