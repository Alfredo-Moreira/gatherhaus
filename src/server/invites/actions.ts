'use server';

import { headers } from 'next/headers';
import type { RsvpResult } from '@/invite-kit/types';
import { env } from '../env';
import { createRateLimiter } from '../rate-limit';
import { isPreviewBot, joinViaOpenLink, recordOpen, saveRsvp } from './rsvp';
import { verifyTurnstile } from './turnstile';

// Guest-facing Server Actions. The page binds the token, so a guest can only ever act on the invite
// they hold. No session: the token is the household's key (ADR-0005).

const TEN_MINUTES = 10 * 60 * 1000;
const perInvite = createRateLimiter({ limit: 20, windowMs: TEN_MINUTES });
let perClient: ReturnType<typeof createRateLimiter> | null = null;

const SLOW_DOWN: RsvpResult = {
  ok: false,
  error: 'That’s a lot of answers in a row. Wait a few minutes and try again.',
};

async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get('cf-connecting-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
}

function clientAllowed(ip: string | null): boolean {
  perClient ??= createRateLimiter({ limit: env().RSVP_RATE_LIMIT, windowMs: TEN_MINUTES });
  return perClient.hit(`ip:${ip ?? 'unknown'}`);
}

export async function submitRsvpAction(token: string, input: unknown): Promise<RsvpResult> {
  const ip = await clientIp();
  if (!perInvite.hit(`invite:${token}`) || !clientAllowed(ip)) return SLOW_DOWN;
  return saveRsvp(token, input);
}

export async function submitOpenRsvpAction(
  openToken: string,
  input: unknown,
  turnstileToken: string | null,
): Promise<RsvpResult> {
  const ip = await clientIp();
  if (!perInvite.hit(`open:${openToken}`) || !clientAllowed(ip)) return SLOW_DOWN;
  if (!(await verifyTurnstile(turnstileToken, ip))) {
    return { ok: false, error: 'The bot check didn’t pass. Wait for it to finish and try again.' };
  }
  return joinViaOpenLink(openToken, input);
}

export async function recordOpenAction(token: string): Promise<void> {
  const h = await headers();
  if (isPreviewBot(h.get('user-agent'))) return;
  await recordOpen(token);
}
