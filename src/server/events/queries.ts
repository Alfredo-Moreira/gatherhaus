import 'server-only';
import { and, asc, eq, sql } from 'drizzle-orm';
import { requireHost } from '../auth/session';
import { db, schema } from '../db/client';

const { events, invitations, rsvps, contacts } = schema;

export type RsvpCounts = {
  invited: number;
  /** Households that said yes / maybe / no, and the people they're bringing. */
  yes: number;
  yesPeople: number;
  maybe: number;
  maybePeople: number;
  no: number;
  /** Households with no reply yet, and how many of them opened the invite. */
  waiting: number;
  waitingOpened: number;
};

export type HostEventSummary = {
  id: string;
  title: string;
  themeSlug: string;
  themeKnobs: Record<string, unknown>;
  status: 'draft' | 'published' | 'cancelled';
  startsAt: Date;
  endsAt: Date | null;
  timezone: string;
  rsvpDeadline: Date | null;
  locationName: string;
  addressCity: string;
  counts: RsvpCounts;
};

const countColumns = {
  invited: sql<number>`count(${invitations.id})::int`,
  yes: sql<number>`count(*) filter (where ${rsvps.status} = 'yes')::int`,
  yesPeople: sql<number>`coalesce(sum(${rsvps.partySize}) filter (where ${rsvps.status} = 'yes'), 0)::int`,
  maybe: sql<number>`count(*) filter (where ${rsvps.status} = 'maybe')::int`,
  maybePeople: sql<number>`coalesce(sum(${rsvps.partySize}) filter (where ${rsvps.status} = 'maybe'), 0)::int`,
  no: sql<number>`count(*) filter (where ${rsvps.status} = 'no')::int`,
  waiting: sql<number>`count(${invitations.id}) filter (where ${rsvps.invitationId} is null)::int`,
  waitingOpened: sql<number>`count(${invitations.id}) filter (where ${rsvps.invitationId} is null and ${invitations.firstOpenedAt} is not null)::int`,
};

/** Every event with its RSVP counts, soonest first. Host only. */
export async function listHostEvents(): Promise<HostEventSummary[]> {
  await requireHost();
  const rows = await db()
    .select({
      id: events.id,
      title: events.title,
      themeSlug: events.themeSlug,
      themeKnobs: events.themeKnobs,
      status: events.status,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      timezone: events.timezone,
      rsvpDeadline: events.rsvpDeadline,
      locationName: events.locationName,
      addressCity: events.addressCity,
      ...countColumns,
    })
    .from(events)
    .leftJoin(invitations, eq(invitations.eventId, events.id))
    .leftJoin(rsvps, eq(rsvps.invitationId, invitations.id))
    .groupBy(events.id)
    .orderBy(asc(events.startsAt));

  return rows.map(
    ({ invited, yes, yesPeople, maybe, maybePeople, no, waiting, waitingOpened, ...event }) => ({
      ...event,
      counts: { invited, yes, yesPeople, maybe, maybePeople, no, waiting, waitingOpened },
    }),
  );
}

export type HostGuest = {
  invitationId: string;
  name: string;
  maxPartySize: number;
  source: 'direct' | 'open_link';
  lastSharedAt: Date | null;
  firstOpenedAt: Date | null;
  rsvp: {
    status: 'yes' | 'no' | 'maybe';
    partySize: number;
    dietary: string;
    note: string;
    respondedVia: 'guest' | 'host';
    updatedAt: Date;
  } | null;
};

export type HostEventDetail = HostEventSummary & {
  hostLine: string;
  addressFull: string;
  guests: HostGuest[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One event with its guest list. Host only. Null when it doesn't exist. */
export async function getHostEvent(id: string): Promise<HostEventDetail | null> {
  await requireHost();
  if (!UUID.test(id)) return null;

  const summary = (await listHostEvents()).find((event) => event.id === id);
  if (!summary) return null;

  const [extra] = await db()
    .select({ hostLine: events.hostLine, addressFull: events.addressFull })
    .from(events)
    .where(eq(events.id, id));

  const rows = await db()
    .select({
      invitationId: invitations.id,
      name: contacts.publicName,
      maxPartySize: invitations.maxPartySize,
      source: invitations.source,
      lastSharedAt: invitations.lastSharedAt,
      firstOpenedAt: invitations.firstOpenedAt,
      status: rsvps.status,
      partySize: rsvps.partySize,
      dietary: rsvps.dietary,
      note: rsvps.note,
      respondedVia: rsvps.respondedVia,
      updatedAt: rsvps.updatedAt,
    })
    .from(invitations)
    .innerJoin(contacts, and(eq(contacts.id, invitations.contactId)))
    .leftJoin(rsvps, eq(rsvps.invitationId, invitations.id))
    .where(eq(invitations.eventId, id))
    .orderBy(asc(contacts.publicName));

  return {
    ...summary,
    hostLine: extra?.hostLine ?? '',
    addressFull: extra?.addressFull ?? '',
    guests: rows.map((row) => ({
      invitationId: row.invitationId,
      name: row.name,
      maxPartySize: row.maxPartySize,
      source: row.source,
      lastSharedAt: row.lastSharedAt,
      firstOpenedAt: row.firstOpenedAt,
      rsvp: row.status
        ? {
            status: row.status,
            partySize: row.partySize ?? 0,
            dietary: row.dietary ?? '',
            note: row.note ?? '',
            respondedVia: row.respondedVia ?? 'guest',
            updatedAt: row.updatedAt ?? new Date(0),
          }
        : null,
    })),
  };
}
