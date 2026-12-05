import 'server-only';
import { asc, sql } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { env } from '../env';
import type { SeedPlan } from './seed-data';

const LOCAL_DB_HOSTS = new Set(['db', 'localhost', '127.0.0.1', 'host.docker.internal']);

/** Seeding and resets only ever touch a local development database. */
export function assertLocalDevDatabase(): void {
  const settings = env();
  const host = new URL(settings.DATABASE_URL).hostname;
  if (!settings.DEV_LOGIN || !settings.isLocal || !LOCAL_DB_HOSTS.has(host)) {
    throw new Error(
      `Refusing: dev seeding needs DEV_LOGIN=true, a localhost PUBLIC_ORIGIN and a local database (got ${host}).`,
    );
  }
}

export async function hasData(): Promise<boolean> {
  const [row] = await db()
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.contacts);
  return (row?.count ?? 0) > 0;
}

/** Drops every table, type and the migration journal. Run migrations afterwards. */
export async function resetDatabase(): Promise<void> {
  assertLocalDevDatabase();
  await db().execute(sql`drop schema if exists drizzle cascade`);
  await db().execute(sql`drop schema public cascade`);
  await db().execute(sql`create schema public`);
}

export async function applySeed(plan: SeedPlan): Promise<void> {
  assertLocalDevDatabase();
  await db().transaction(async (tx) => {
    if (plan.users.length) await tx.insert(schema.user).values(plan.users).onConflictDoNothing();
    await tx.insert(schema.contacts).values(plan.contacts);
    await tx.insert(schema.events).values(plan.events);
    await tx.insert(schema.invitations).values(plan.invitations);
    await tx.insert(schema.rsvps).values(plan.rsvps);
  });
}

export type DevInviteLink = {
  eventTitle: string;
  themeSlug: string;
  eventStatus: string;
  guest: string;
  state: string;
  path: string;
};

/** Every seeded invite with the theme state it shows (fixture names from theme-system.md). */
export async function devInviteLinks(now = new Date()): Promise<DevInviteLink[]> {
  const rows = await db()
    .select({
      eventTitle: schema.events.title,
      themeSlug: schema.events.themeSlug,
      eventStatus: schema.events.status,
      startsAt: schema.events.startsAt,
      endsAt: schema.events.endsAt,
      deadline: schema.events.rsvpDeadline,
      guest: schema.contacts.publicName,
      source: schema.invitations.source,
      token: schema.invitations.token,
      rsvp: schema.rsvps.status,
    })
    .from(schema.invitations)
    .innerJoin(schema.events, sql`${schema.events.id} = ${schema.invitations.eventId}`)
    .innerJoin(schema.contacts, sql`${schema.contacts.id} = ${schema.invitations.contactId}`)
    .leftJoin(schema.rsvps, sql`${schema.rsvps.invitationId} = ${schema.invitations.id}`)
    .orderBy(asc(schema.events.startsAt), asc(schema.contacts.publicName));

  return rows.map((r) => {
    const end = r.endsAt ?? new Date(r.startsAt.getTime() + 6 * 60 * 60 * 1000);
    const state =
      r.eventStatus === 'draft'
        ? 'draft (preview only)'
        : r.eventStatus === 'cancelled'
          ? 'cancelled'
          : end < now
            ? 'over'
            : r.deadline && r.deadline < now
              ? 'deadline-passed'
              : r.rsvp
                ? `confirmed-${r.rsvp}`
                : 'fresh';
    return {
      eventTitle: r.eventTitle,
      themeSlug: r.themeSlug,
      eventStatus: r.eventStatus,
      guest: r.source === 'open_link' ? `${r.guest} (via open link)` : r.guest,
      state,
      path: `/i/${r.token}`,
    };
  });
}

export async function devOpenLinks(): Promise<Array<{ eventTitle: string; path: string }>> {
  const rows = await db()
    .select({ title: schema.events.title, token: schema.events.openLinkToken })
    .from(schema.events)
    .where(sql`${schema.events.openLinkEnabled}`);
  return rows.map((r) => ({ eventTitle: r.title, path: `/o/${r.token}` }));
}
