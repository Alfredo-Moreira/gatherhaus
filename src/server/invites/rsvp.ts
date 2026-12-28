import 'server-only';
import { and, eq, ne, sql } from 'drizzle-orm';
import { fieldErrors, rsvpInputSchema } from '@/invite-kit/rsvp-schema';
import type { RsvpResult } from '@/invite-kit/types';
import { db, schema } from '../db/client';
import { generateToken, TOKEN_PATTERN } from './tokens';
import { isEventOver, rsvpIsOpen } from './view';

const { events, invitations, contacts, rsvps } = schema;

const UNAVAILABLE: RsvpResult = { ok: false, error: 'This invite isn’t available any more.' };

function closedReason(
  event: Pick<typeof events.$inferSelect, 'status' | 'startsAt' | 'endsAt'>,
  now: Date,
): RsvpResult {
  if (event.status === 'cancelled') return { ok: false, error: 'This event was cancelled.' };
  if (isEventOver(event, now)) return { ok: false, error: 'This event has already happened.' };
  return { ok: false, error: 'Replies are closed. Get in touch with the hosts to change yours.' };
}

/** A household answers (or changes its answer) through its personal link. */
export async function saveRsvp(token: string, raw: unknown, now = new Date()): Promise<RsvpResult> {
  if (!TOKEN_PATTERN.test(token)) return UNAVAILABLE;
  const [row] = await db()
    .select({
      invitationId: invitations.id,
      maxPartySize: invitations.maxPartySize,
      status: events.status,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      rsvpDeadline: events.rsvpDeadline,
    })
    .from(invitations)
    .innerJoin(events, eq(events.id, invitations.eventId))
    .where(and(eq(invitations.token, token), ne(events.status, 'draft')));
  if (!row) return UNAVAILABLE;
  if (!rsvpIsOpen(row, now)) return closedReason(row, now);

  const parsed = rsvpInputSchema({ maxPartySize: row.maxPartySize, needsName: false }).safeParse(
    raw,
  );
  if (!parsed.success) {
    return { ok: false, error: 'Check your answers.', fieldErrors: fieldErrors(parsed.error) };
  }
  const { status, partySize, dietary, note } = parsed.data;
  const answer = { status, partySize, dietary, note, respondedVia: 'guest' as const };
  await db()
    .insert(rsvps)
    .values({ invitationId: row.invitationId, ...answer })
    .onConflictDoUpdate({ target: rsvps.invitationId, set: { ...answer, updatedAt: now } });
  return { ok: true, rsvp: { status, partySize, dietary, note } };
}

/**
 * Someone answers through the event's open link: they join the address book with their own
 * personal link, auto-accepted and flagged (ADR-0005), and move to that link.
 */
export async function joinViaOpenLink(
  openToken: string,
  raw: unknown,
  now = new Date(),
): Promise<RsvpResult> {
  if (!TOKEN_PATTERN.test(openToken)) return UNAVAILABLE;
  const [event] = await db()
    .select()
    .from(events)
    .where(
      and(
        eq(events.openLinkToken, openToken),
        eq(events.openLinkEnabled, true),
        ne(events.status, 'draft'),
      ),
    );
  if (!event) return UNAVAILABLE;
  if (!rsvpIsOpen(event, now)) return closedReason(event, now);

  const parsed = rsvpInputSchema({
    maxPartySize: event.openLinkMaxPartySize,
    needsName: true,
  }).safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: 'Check your answers.', fieldErrors: fieldErrors(parsed.error) };
  }
  const { name, status, partySize, dietary, note } = parsed.data;
  const token = generateToken();

  await db().transaction(async (tx) => {
    const [contact] = await tx
      .insert(contacts)
      .values({
        name,
        publicName: name,
        defaultPartySize: Math.max(1, partySize),
        source: 'open_link',
      })
      .returning({ id: contacts.id });
    const [invitation] = await tx
      .insert(invitations)
      .values({
        eventId: event.id,
        contactId: contact!.id,
        token,
        maxPartySize: event.openLinkMaxPartySize,
        source: 'open_link',
        firstOpenedAt: now,
        lastOpenedAt: now,
      })
      .returning({ id: invitations.id });
    await tx.insert(rsvps).values({
      invitationId: invitation!.id,
      status,
      partySize,
      dietary,
      note,
      respondedVia: 'guest',
    });
  });

  return { ok: true, redirectTo: `/i/${token}?joined=1` };
}

/** The guest's browser opened the invite (after hydration, so never a link-preview crawler). */
export async function recordOpen(token: string, now = new Date()): Promise<void> {
  if (!TOKEN_PATTERN.test(token)) return;
  await db()
    .update(invitations)
    .set({ firstOpenedAt: sql`coalesce(${invitations.firstOpenedAt}, ${now})`, lastOpenedAt: now })
    .where(eq(invitations.token, token));
}

const PREVIEW_BOTS =
  /whatsapp|facebookexternalhit|facebot|twitterbot|slackbot|telegrambot|discordbot|linkedinbot|skypeuripreview|applebot|googlebot|bingbot|pinterest|redditbot|embedly|bot\b|crawler|spider|preview/i;

/** Link-preview crawlers and other bots. A second line of defense behind the client beacon. */
export function isPreviewBot(userAgent: string | null): boolean {
  return !userAgent || PREVIEW_BOTS.test(userAgent);
}
