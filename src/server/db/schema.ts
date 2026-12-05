import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// Data model: docs/architecture/overview.md#data-model

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// --- Better Auth (model names user/session/account/verification) ----------------------------

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('session_user_id_idx').on(t.userId)],
);

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('account_user_id_idx').on(t.userId)],
);

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
);

// --- gatherhaus ------------------------------------------------------------------------------

export const contactSource = pgEnum('contact_source', ['manual', 'open_link']);
export const eventStatus = pgEnum('event_status', ['draft', 'published', 'cancelled']);
export const invitationSource = pgEnum('invitation_source', ['direct', 'open_link']);
export const rsvpStatus = pgEnum('rsvp_status', ['yes', 'no', 'maybe']);
export const rsvpChannel = pgEnum('rsvp_channel', ['guest', 'host']);

export const media = pgTable('media', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** Directory under UPLOADS_DIR holding the processed widths. */
  path: text('path').notNull(),
  mime: text('mime').notNull(),
  widths: integer('widths').array().notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  alt: text('alt').notNull().default(''),
  createdAt: createdAt(),
});

/** A household in the address book: the unit that is invited and RSVPs. */
export const contacts = pgTable(
  'contacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Host-facing, e.g. "Ana & Rui (neighbors)". */
    name: text('name').notNull(),
    /** Guest-facing, shown in "who's coming". */
    publicName: text('public_name').notNull(),
    defaultPartySize: integer('default_party_size').notNull().default(2),
    phone: text('phone'),
    email: text('email'),
    notes: text('notes').notNull().default(''),
    tags: text('tags')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    source: contactSource('source').notNull().default('manual'),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('contacts_party_size_check', sql`${t.defaultPartySize} between 1 and 20`),
    index('contacts_tags_idx').using('gin', t.tags),
  ],
);

export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    title: text('title').notNull(),
    hostLine: text('host_line').notNull().default(''),
    /** Markdown subset; sanitized when rendered. */
    description: text('description').notNull().default(''),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    /** IANA zone the event is shown in, e.g. America/New_York. */
    timezone: text('timezone').notNull(),
    locationName: text('location_name').notNull().default(''),
    /** Only ever serialized when the invite's address is visible (buildInviteView). */
    addressFull: text('address_full').notNull().default(''),
    addressCity: text('address_city').notNull().default(''),
    mapUrl: text('map_url'),
    coverMediaId: uuid('cover_media_id').references(() => media.id, { onDelete: 'set null' }),
    rsvpDeadline: timestamp('rsvp_deadline', { withTimezone: true }),
    themeSlug: text('theme_slug').notNull(),
    themeKnobs: jsonb('theme_knobs').$type<Record<string, unknown>>().notNull().default({}),
    showGuestList: boolean('show_guest_list').notNull().default(false),
    openLinkEnabled: boolean('open_link_enabled').notNull().default(false),
    openLinkToken: text('open_link_token').notNull().unique(),
    openLinkMaxPartySize: integer('open_link_max_party_size').notNull().default(2),
    shareMessageTemplate: text('share_message_template')
      .notNull()
      .default("Hi {name}! You're invited to {title} 🎉 {link}"),
    status: eventStatus('status').notNull().default('draft'),
    createdBy: text('created_by').references(() => user.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('events_starts_at_idx').on(t.startsAt),
    check('events_open_link_party_size_check', sql`${t.openLinkMaxPartySize} between 1 and 20`),
  ],
);

export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    contactId: uuid('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'restrict' }),
    /** 128-bit random, base62. The household's key to its invite. */
    token: text('token').notNull().unique(),
    maxPartySize: integer('max_party_size').notNull(),
    source: invitationSource('source').notNull().default('direct'),
    lastSharedAt: timestamp('last_shared_at', { withTimezone: true }),
    firstOpenedAt: timestamp('first_opened_at', { withTimezone: true }),
    lastOpenedAt: timestamp('last_opened_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('invitations_event_contact_idx').on(t.eventId, t.contactId),
    index('invitations_contact_id_idx').on(t.contactId),
    check('invitations_party_size_check', sql`${t.maxPartySize} between 1 and 20`),
  ],
);

export const rsvps = pgTable(
  'rsvps',
  {
    invitationId: uuid('invitation_id')
      .primaryKey()
      .references(() => invitations.id, { onDelete: 'cascade' }),
    status: rsvpStatus('status').notNull(),
    partySize: integer('party_size').notNull(),
    dietary: text('dietary').notNull().default(''),
    note: text('note').notNull().default(''),
    respondedVia: rsvpChannel('responded_via').notNull().default('guest'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('rsvps_party_size_check', sql`${t.partySize} between 0 and 20`),
    check('rsvps_dietary_length_check', sql`char_length(${t.dietary}) <= 200`),
    check('rsvps_note_length_check', sql`char_length(${t.note}) <= 500`),
  ],
);
