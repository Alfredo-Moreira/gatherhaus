import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { env } from '../env';
import { isHostEmail } from './allowlist';
import { auth } from './auth';

export type Host = { id: string; name: string; email: string; image: string | null };

/** The signed-in host, or null. Re-checks the allowlist on every request (ADR-0006). */
export async function getHost(): Promise<Host | null> {
  // Read the request first: it ends prerendering before auth() touches settings that only
  // exist at run time.
  const requestHeaders = await headers();
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session || !isHostEmail(session.user.email, env().HOST_EMAILS)) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
}

/** For host pages, Server Actions and route handlers: the host, or a redirect to sign-in. */
export async function requireHost(): Promise<Host> {
  const host = await getHost();
  // Locally (DEV_LOGIN), a stale cookie after a database reset signs straight back in.
  if (!host) redirect(env().DEV_LOGIN ? '/dev/sign-in' : '/sign-in');
  return host;
}
