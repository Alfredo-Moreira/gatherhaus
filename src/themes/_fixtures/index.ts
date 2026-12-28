import { renderDescription } from '@/invite-kit/markdown';
import { parseKnobs, type ThemeManifest } from '@/invite-kit/theme';
import type { InviteView } from '@/invite-kit/types';

// A sample InviteView for every state a theme must render (docs/themes/theme-system.md#required-states).
// Previews and the contract tests use these; no database involved. Dates are relative to `now`.

export const FIXTURES = [
  'fresh',
  'confirmed-yes',
  'confirmed-no',
  'confirmed-maybe',
  'editing',
  'deadline-passed',
  'cancelled',
  'over',
  'open-link',
  'open-joined',
  'guest-list',
  'long-text',
] as const;

export type FixtureName = (typeof FIXTURES)[number];

export function isFixtureName(value: unknown): value is FixtureName {
  return typeof value === 'string' && (FIXTURES as readonly string[]).includes(value);
}

export const FIXTURE_LABELS: Record<FixtureName, string> = {
  fresh: 'New invite',
  'confirmed-yes': 'Said yes',
  'confirmed-no': 'Said no',
  'confirmed-maybe': 'Said maybe',
  editing: 'Changing the answer',
  'deadline-passed': 'Replies closed',
  cancelled: 'Cancelled',
  over: 'Event over',
  'open-link': 'Open link',
  'open-joined': 'Joined via open link',
  'guest-list': 'Who’s coming',
  'long-text': 'Long text',
};

/** The address fixtures use. Open-link states must never contain it. */
export const FIXTURE_ADDRESS = '48 Juniper Lane, Maplewood, NJ 07040';

const DAY = 24 * 60 * 60 * 1000;

/** 7 PM US Eastern (23:00 UTC), `days` from now. */
function evening(now: Date, days: number): Date {
  const date = new Date(now.getTime() + days * DAY);
  date.setUTCHours(23, 0, 0, 0);
  return date;
}

const GUESTS = [
  { publicName: 'The Silvas', partySize: 4 },
  { publicName: 'Ana & Rui', partySize: 2 },
  { publicName: 'Grandma Rosa', partySize: 1 },
  { publicName: 'Lena', partySize: 1 },
  { publicName: 'Noor & Sami', partySize: 2 },
  { publicName: 'The Okafors', partySize: 5 },
];

export function fixtureView(
  name: FixtureName,
  theme: ThemeManifest,
  { now = new Date(), knobs = {} }: { now?: Date; knobs?: Record<string, unknown> } = {},
): InviteView {
  const startsAt = evening(now, 16);
  const title = theme.sample.title;
  const base: InviteView = {
    mode: 'personal',
    isPreview: true,
    key: `preview-${theme.slug}`,
    event: {
      title,
      hostLine: theme.sample.hostLine,
      descriptionHtml: renderDescription(theme.sample.description),
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + 4 * 60 * 60 * 1000).toISOString(),
      timezone: 'America/New_York',
      locationName: 'Our place',
      city: 'Maplewood, NJ',
      address: FIXTURE_ADDRESS,
      mapUrl:
        'https://www.google.com/maps/search/?api=1&query=48%20Juniper%20Lane%2C%20Maplewood%2C%20NJ',
      coverImage: null,
      rsvpDeadline: evening(now, 10).toISOString(),
      status: 'published',
      isOver: false,
      knobs: parseKnobs(theme.knobs, { ...theme.sample.knobs, ...knobs }),
    },
    guest: { publicName: 'The Silvas', maxPartySize: 4 },
    rsvp: null,
    rsvpOpen: true,
    addressVisible: true,
    openLink: null,
    justJoined: false,
    guestList: null,
    calendar: {
      icsUrl: null,
      googleUrl: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}`,
    },
  };
  const yes = {
    status: 'yes' as const,
    partySize: 3,
    dietary: 'Leo: no nuts',
    note: 'We’ll bring cookies!',
  };

  switch (name) {
    case 'fresh':
      return base;
    case 'confirmed-yes':
    case 'editing':
      return { ...base, rsvp: yes };
    case 'confirmed-no':
      return {
        ...base,
        rsvp: { status: 'no', partySize: 0, dietary: '', note: 'Out of town, have the best time!' },
      };
    case 'confirmed-maybe':
      return {
        ...base,
        rsvp: { status: 'maybe', partySize: 2, dietary: '', note: 'Depends on flights' },
      };
    case 'deadline-passed':
      return {
        ...base,
        event: { ...base.event, rsvpDeadline: evening(now, -1).toISOString() },
        rsvp: { status: 'maybe', partySize: 2, dietary: '', note: '' },
        rsvpOpen: false,
      };
    case 'cancelled':
      return { ...base, event: { ...base.event, status: 'cancelled' }, rsvp: yes, rsvpOpen: false };
    case 'over': {
      const past = evening(now, -20);
      return {
        ...base,
        event: {
          ...base.event,
          startsAt: past.toISOString(),
          endsAt: new Date(past.getTime() + 4 * 60 * 60 * 1000).toISOString(),
          rsvpDeadline: evening(now, -26).toISOString(),
          isOver: true,
        },
        rsvp: yes,
        rsvpOpen: false,
        guestList: GUESTS,
      };
    }
    case 'open-link':
      return {
        ...base,
        mode: 'open',
        event: { ...base.event, address: null, mapUrl: null },
        guest: null,
        addressVisible: false,
        openLink: { maxPartySize: 2, turnstileSiteKey: null },
      };
    case 'open-joined':
      return {
        ...base,
        guest: { publicName: 'Lena', maxPartySize: 2 },
        rsvp: { status: 'yes', partySize: 1, dietary: 'Vegetarian', note: '' },
        justJoined: true,
      };
    case 'guest-list':
      return { ...base, guestList: GUESTS };
    case 'long-text':
      return {
        ...base,
        event: {
          ...base.event,
          title: 'The Extremely Long Annual Winter Solstice Neighborhood Supper',
          hostLine:
            'Hosted by Ana, Miguel, Grandma Rosa and the whole Juniper Lane crew (and the dog)',
          locationName: 'The big house at the end of the lane, past the red mailbox',
          descriptionHtml: renderDescription(
            `${theme.sample.description}\n\nWe’ll start with drinks on the porch while the last guests find parking, then move inside for dinner around seven. There will be a vegetarian main, plenty of sides and more dessert than anyone needs.\n\nKids are welcome. There’s a quiet room upstairs with blankets and a movie for anyone who needs a break. Parking is on the street, so leave the driveway clear for Grandma Rosa.`,
          ),
        },
        guest: { publicName: 'Tío Carlos, Marta, Inês, Rafael and Baby Sofia', maxPartySize: 5 },
      };
  }
}
