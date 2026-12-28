import 'server-only';
import { and, asc, eq, ne } from 'drizzle-orm';
import type { InviteView } from '@/invite-kit/types';
import { db, schema } from '../db/client';
import { env } from '../env';
import { TOKEN_PATTERN } from './tokens';
import { buildInviteView } from './view';

const { events, invitations, contacts, rsvps } = schema;

export type LoadedInvite = { slug: string; invite: InviteView };

/** Households that said yes, for "who's coming". Public names only. */
async function yesList(eventId: string) {
  return db()
    .select({ publicName: contacts.publicName, partySize: rsvps.partySize })
    .from(rsvps)
    .innerJoin(invitations, eq(invitations.id, rsvps.invitationId))
    .innerJoin(contacts, eq(contacts.id, invitations.contactId))
    .where(and(eq(invitations.eventId, eventId), eq(rsvps.status, 'yes')))
    .orderBy(asc(rsvps.createdAt));
}

/**
 * A personal invite by token. Null for unknown tokens and draft events alike, so the page can't
 * tell anyone which it was.
 */
export async function loadPersonalInvite(
  token: string,
  { justJoined = false, now = new Date() } = {},
): Promise<LoadedInvite | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const [row] = await db()
    .select({
      event: events,
      invitationToken: invitations.token,
      maxPartySize: invitations.maxPartySize,
      publicName: contacts.publicName,
      rsvp: {
        status: rsvps.status,
        partySize: rsvps.partySize,
        dietary: rsvps.dietary,
        note: rsvps.note,
      },
    })
    .from(invitations)
    .innerJoin(events, eq(events.id, invitations.eventId))
    .innerJoin(contacts, eq(contacts.id, invitations.contactId))
    .leftJoin(rsvps, eq(rsvps.invitationId, invitations.id))
    .where(and(eq(invitations.token, token), ne(events.status, 'draft')));
  if (!row) return null;

  const invite = buildInviteView({
    mode: 'personal',
    event: row.event,
    invitation: {
      token: row.invitationToken,
      publicName: row.publicName,
      maxPartySize: row.maxPartySize,
    },
    rsvp: row.rsvp?.status ? (row.rsvp as NonNullable<InviteView['rsvp']>) : null,
    guestList: row.event.showGuestList ? await yesList(row.event.id) : [],
    justJoined,
    now,
  });
  return { slug: row.event.themeSlug, invite };
}

/** An event's open link. Null when unknown, turned off, or the event is a draft. */
export async function loadOpenInvite(
  openToken: string,
  { now = new Date() } = {},
): Promise<LoadedInvite | null> {
  if (!TOKEN_PATTERN.test(openToken)) return null;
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
  if (!event) return null;

  const invite = buildInviteView({
    mode: 'open',
    event,
    invitation: null,
    rsvp: null,
    guestList: event.showGuestList ? await yesList(event.id) : [],
    turnstileSiteKey: env().TURNSTILE_SITE_KEY ?? null,
    now,
  });
  return { slug: event.themeSlug, invite };
}
