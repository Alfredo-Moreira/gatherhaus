import { createHash } from 'node:crypto';
import type { InferInsertModel } from 'drizzle-orm';
import type { contacts, events, invitations, rsvps, user } from '../db/schema';
import { deterministicToken } from '../invites/tokens';

// Mock data for local development (docker compose). Built around the theme contract: one event
// per starter theme and every invite state a theme must render (docs/themes/theme-system.md).
// Everything is derived from labels, so ids and links stay the same across reseeds.

type ContactRow = InferInsertModel<typeof contacts>;
type EventRow = InferInsertModel<typeof events>;
type InvitationRow = InferInsertModel<typeof invitations>;
type RsvpRow = InferInsertModel<typeof rsvps>;
type UserRow = InferInsertModel<typeof user>;

export type SeedPlan = {
  users: UserRow[];
  contacts: ContactRow[];
  events: EventRow[];
  invitations: InvitationRow[];
  rsvps: RsvpRow[];
};

/** A stable UUID (v4 layout) from a label. Dev data only. */
export function devId(label: string): string {
  const hex = createHash('sha256').update(`gatherhaus-dev-id:${label}`).digest('hex');
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const CONTACTS: Array<{
  key: string;
  name: string;
  publicName?: string;
  size: number;
  tags: string[];
  notes?: string;
  phone?: string;
  source?: 'manual' | 'open_link';
}> = [
  { key: 'silvas', name: 'The Silvas', size: 4, tags: ['family'], notes: 'Kids: Mia (6), Leo (9)' },
  {
    key: 'ana-rui',
    name: 'Ana & Rui (next door)',
    publicName: 'Ana & Rui',
    size: 2,
    tags: ['neighbors'],
  },
  { key: 'grandma-rosa', name: 'Grandma Rosa', size: 1, tags: ['family'], notes: 'Needs a ride' },
  { key: 'okafors', name: 'The Okafors', size: 5, tags: ['friends', 'family-friends'] },
  { key: 'jamie', name: 'Jamie Chen (work)', publicName: 'Jamie Chen', size: 2, tags: ['work'] },
  { key: 'priya-dev', name: 'Priya & Dev', size: 2, tags: ['friends'], phone: '+1 555 0142' },
  { key: 'marcus', name: 'Marcus Bell', size: 1, tags: ['friends'] },
  { key: 'lindqvists', name: 'The Lindqvists', size: 3, tags: ['neighbors'] },
  { key: 'tio-carlos', name: 'Tío Carlos & Marta', size: 2, tags: ['family'] },
  { key: 'bea-tom', name: 'Bea & Tom', size: 2, tags: ['friends'] },
  { key: 'kenji', name: 'Kenji Watanabe (work)', publicName: 'Kenji', size: 1, tags: ['work'] },
  { key: 'garcias', name: 'The Garcias', size: 4, tags: ['neighbors'] },
  { key: 'noor-sami', name: 'Noor & Sami', size: 2, tags: ['friends'] },
  { key: 'lena', name: 'Lena Park', publicName: 'Lena', size: 1, tags: [], source: 'open_link' },
];

type Reply = {
  status: 'yes' | 'no' | 'maybe';
  size?: number;
  dietary?: string;
  note?: string;
  via?: 'guest' | 'host';
};
/** pending: 'unsent' (never shared), 'sent' (shared, not opened), 'opened' (opened, no reply). */
type Guest = {
  contact: string;
  reply?: Reply;
  pending?: 'unsent' | 'sent' | 'opened';
  source?: 'open_link';
};

type EventSpec = {
  key: string;
  title: string;
  theme: string;
  status: 'draft' | 'published' | 'cancelled';
  startsInDays: number;
  hours: number;
  deadlineInDays: number | null;
  knobs: Record<string, unknown>;
  showGuestList: boolean;
  openLink: boolean;
  description: string;
  guests: Guest[];
};

const EVENTS: EventSpec[] = [
  {
    key: 'holiday',
    title: 'Holiday Glow Dinner',
    theme: 'holiday-glow',
    status: 'published',
    startsInDays: 16,
    hours: 4,
    deadlineInDays: 10,
    knobs: {
      accentColor: '#e8b04a',
      snow: 'gentle',
      intro: true,
      tagline: 'Come in from the cold',
    },
    showGuestList: true,
    openLink: true,
    description:
      'A long table, a warm kitchen and too many desserts.\n\nCome as you are. Ugly sweaters **strongly encouraged**.',
    guests: [
      {
        contact: 'silvas',
        reply: {
          status: 'yes',
          size: 4,
          dietary: 'Leo: no nuts',
          note: "We'll bring the cookies!",
        },
      },
      { contact: 'ana-rui', reply: { status: 'yes', size: 2 } },
      {
        contact: 'grandma-rosa',
        reply: { status: 'yes', size: 1, note: 'Can someone pick me up?', via: 'host' },
      },
      { contact: 'okafors', reply: { status: 'maybe', size: 3, note: 'Depends on flights' } },
      { contact: 'jamie', reply: { status: 'no', note: 'Out of town, have the best time!' } },
      { contact: 'priya-dev', reply: { status: 'no' } },
      { contact: 'marcus', pending: 'opened' },
      { contact: 'lindqvists', pending: 'sent' },
      { contact: 'tio-carlos', pending: 'unsent' },
      {
        contact: 'lena',
        source: 'open_link',
        reply: { status: 'yes', size: 1, dietary: 'Vegetarian' },
      },
    ],
  },
  {
    key: 'birthday',
    title: "Bea's 40th Birthday Bash",
    theme: 'birthday-bash',
    status: 'published',
    startsInDays: 30,
    hours: 5,
    deadlineInDays: 23,
    knobs: { palette: 'pop', honoree: 'Bea', age: 40, confetti: 'party', intro: true },
    showGuestList: true,
    openLink: false,
    description: 'Forty looks good on her. Dancing shoes required, gifts optional.',
    guests: [
      { contact: 'bea-tom', reply: { status: 'yes', size: 2 } },
      { contact: 'noor-sami', reply: { status: 'yes', size: 2, dietary: 'Sami: vegetarian' } },
      { contact: 'okafors', reply: { status: 'yes', size: 5, note: 'Bringing the speaker 🔊' } },
      { contact: 'kenji', reply: { status: 'maybe', size: 1 } },
      { contact: 'garcias', pending: 'sent' },
      { contact: 'marcus', pending: 'opened' },
    ],
  },
  {
    key: 'soiree',
    title: 'Garden Supper Club',
    theme: 'elegant-soiree',
    status: 'draft',
    startsInDays: 45,
    hours: 3,
    deadlineInDays: 38,
    knobs: { envelopeColor: 'sage', foil: 'gold', monogram: 'M', intro: true },
    showGuestList: false,
    openLink: false,
    description: 'Five courses, candlelight and a very good playlist. Dress: garden party best.',
    guests: [
      { contact: 'ana-rui', pending: 'unsent' },
      { contact: 'priya-dev', pending: 'unsent' },
      { contact: 'bea-tom', pending: 'unsent' },
    ],
  },
  {
    key: 'summer',
    title: 'Summer Kickoff BBQ',
    theme: 'backyard-summer',
    status: 'published',
    startsInDays: 5,
    hours: 5,
    deadlineInDays: -1,
    knobs: {
      accentColor: '#ff7a45',
      fireflies: true,
      intro: true,
      tagline: 'Burgers, lawn games, long light',
    },
    showGuestList: true,
    openLink: false,
    description: 'Grill on at 4. Bring a chair and your best lawn-game trash talk.',
    guests: [
      { contact: 'garcias', reply: { status: 'yes', size: 4 } },
      { contact: 'lindqvists', reply: { status: 'yes', size: 3, dietary: 'Gluten-free for Elsa' } },
      { contact: 'silvas', reply: { status: 'maybe', size: 3 } },
      { contact: 'kenji', reply: { status: 'no' } },
      { contact: 'tio-carlos', pending: 'opened' },
    ],
  },
  {
    key: 'nye',
    title: "New Year's Eve Party",
    theme: 'holiday-glow',
    status: 'cancelled',
    startsInDays: 27,
    hours: 6,
    deadlineInDays: 20,
    knobs: { accentColor: '#c9a3ff', snow: 'blizzard', intro: true, tagline: 'Out with the old' },
    showGuestList: false,
    openLink: false,
    description: 'Champagne at midnight. (Sadly cancelled, see you next year!)',
    guests: [
      { contact: 'noor-sami', reply: { status: 'yes', size: 2 } },
      { contact: 'marcus', reply: { status: 'yes', size: 1 } },
    ],
  },
  {
    key: 'harvest',
    title: 'Fall Harvest Potluck',
    theme: 'elegant-soiree',
    status: 'published',
    startsInDays: -20,
    hours: 4,
    deadlineInDays: -26,
    knobs: { envelopeColor: 'burgundy', foil: 'rose-gold', monogram: 'M', intro: false },
    showGuestList: true,
    openLink: false,
    description: 'Bring a dish that tastes like autumn.',
    guests: [
      { contact: 'silvas', reply: { status: 'yes', size: 4 } },
      { contact: 'ana-rui', reply: { status: 'yes', size: 2 } },
      { contact: 'okafors', reply: { status: 'yes', size: 5 } },
      { contact: 'jamie', reply: { status: 'no' } },
    ],
  },
];

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/** Evening-ish in US Eastern (23:00 UTC), `days` from `now`. */
function eveningIn(now: Date, days: number): Date {
  const d = new Date(now.getTime() + days * DAY);
  d.setUTCHours(23, 0, 0, 0);
  return d;
}

function displayName(email: string): string {
  return email
    .split('@')[0]!
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function buildSeed({ now, hostEmails }: { now: Date; hostEmails: string[] }): SeedPlan {
  const users: UserRow[] = hostEmails.map((email) => ({
    id: devId(`user/${email}`),
    email,
    name: displayName(email),
    emailVerified: true,
  }));

  const contactRows: ContactRow[] = CONTACTS.map((c) => ({
    id: devId(`contact/${c.key}`),
    name: c.name,
    publicName: c.publicName ?? c.name,
    defaultPartySize: c.size,
    phone: c.phone ?? null,
    notes: c.notes ?? '',
    tags: c.tags,
    source: c.source ?? 'manual',
  }));
  const sizeOf = new Map(CONTACTS.map((c) => [c.key, c.size]));

  const eventRows: EventRow[] = [];
  const invitationRows: InvitationRow[] = [];
  const rsvpRows: RsvpRow[] = [];

  for (const spec of EVENTS) {
    const startsAt = eveningIn(now, spec.startsInDays);
    const eventId = devId(`event/${spec.key}`);
    eventRows.push({
      id: eventId,
      title: spec.title,
      hostLine: 'Hosted by the Moreiras',
      description: spec.description,
      startsAt,
      endsAt: new Date(startsAt.getTime() + spec.hours * HOUR),
      timezone: 'America/New_York',
      locationName: 'Our place',
      addressFull: '48 Juniper Lane, Maplewood, NJ 07040',
      addressCity: 'Maplewood, NJ',
      mapUrl: 'https://maps.google.com/?q=48+Juniper+Lane+Maplewood+NJ',
      rsvpDeadline: spec.deadlineInDays === null ? null : eveningIn(now, spec.deadlineInDays),
      themeSlug: spec.theme,
      themeKnobs: spec.knobs,
      showGuestList: spec.showGuestList,
      openLinkEnabled: spec.openLink,
      openLinkToken: deterministicToken(`${spec.key}/open`),
      openLinkMaxPartySize: 2,
      status: spec.status,
      createdBy: users[0]?.id ?? null,
    });

    spec.guests.forEach((guest, index) => {
      const invitationId = devId(`invitation/${spec.key}/${guest.contact}`);
      const shared = guest.pending !== 'unsent' && spec.status !== 'draft';
      const opened = Boolean(guest.reply) || guest.pending === 'opened';
      // Stagger activity so the dashboard has an order to it.
      const sharedAt = new Date(now.getTime() - (10 - index) * HOUR - 2 * DAY);
      invitationRows.push({
        id: invitationId,
        eventId,
        contactId: devId(`contact/${guest.contact}`),
        token: deterministicToken(`${spec.key}/${guest.contact}`),
        maxPartySize: guest.source === 'open_link' ? 2 : sizeOf.get(guest.contact)!,
        source: guest.source ?? 'direct',
        lastSharedAt: shared && guest.source !== 'open_link' ? sharedAt : null,
        firstOpenedAt: opened ? new Date(sharedAt.getTime() + 20 * 60 * 1000) : null,
        lastOpenedAt: opened ? new Date(sharedAt.getTime() + 3 * HOUR) : null,
      });
      if (guest.reply) {
        rsvpRows.push({
          invitationId,
          status: guest.reply.status,
          partySize: guest.reply.status === 'no' ? 0 : (guest.reply.size ?? 1),
          dietary: guest.reply.dietary ?? '',
          note: guest.reply.note ?? '',
          respondedVia: guest.reply.via ?? 'guest',
        });
      }
    });
  }

  return {
    users,
    contacts: contactRows,
    events: eventRows,
    invitations: invitationRows,
    rsvps: rsvpRows,
  };
}
