import 'server-only';
import { env } from '../env';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Cloudflare Turnstile check for open-link RSVPs. Without a secret (local development only; env.ts
 * requires one on a public origin) the check is skipped.
 */
export async function verifyTurnstile(
  token: string | null,
  remoteIp: string | null,
): Promise<boolean> {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) return env().isLocal;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set('remoteip', remoteIp);
  try {
    const response = await fetch(VERIFY_URL, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5000),
    });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}
