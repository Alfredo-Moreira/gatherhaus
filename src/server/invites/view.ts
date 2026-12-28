import 'server-only';
import { createHash } from 'node:crypto';
import type { InviteRsvp, InviteView } from '@/invite-kit/types';
import { parseKnobs } from '@/invite-kit/theme';
import { getTheme } from '@/themes/registry';
import type { events } from '../db/schema';
import { googleCalendarUrl } from './calendar';
import { renderDescription } from '@/invite-kit/markdown';

type EventRecord = typeof events.$inferSelect;

const DEFAULT_LENGTH_MS = 6 * 60 * 60 * 1000;

export function isEventOver(event: Pick<EventRecord, 'startsAt' | 'endsAt'>, now: Date): boolean {
  const end = event.endsAt ?? new Date(event.startsAt.getTime() + DEFAULT_LENGTH_MS);
  return end < now;
}

export function rsvpIsOpen(
  event: Pick<EventRecord, 'status' | 'startsAt' | 'endsAt' | 'rsvpDeadline'>,
  now: Date,
): boolean {
  return (
    event.status === 'published' &&
    !isEventOver(event, now) &&
    (!event.rsvpDeadline || event.rsvpDeadline > now)
  );
}

function mapSearchUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/**
 * The only place that decides what a theme sees. The full address and map link leave the server
 * only on personal links; open links get the place name and city.
 */
export function buildInviteView({
  mode,
  event,
  invitation,
  rsvp,
  guestList,
  justJoined = false,
  turnstileSiteKey = null,
  now,
}: {
  mode: 'personal' | 'open';
  event: EventRecord;
  invitation: { token: string; publicName: string; maxPartySize: number } | null;
  rsvp: InviteRsvp | null;
  guestList: { publicName: string; partySize: number }[];
  justJoined?: boolean;
  turnstileSiteKey?: string | null;
  now: Date;
}): InviteView {
  if (event.status === 'draft') throw new Error('draft events have no invite view');
  const addressVisible = mode === 'personal' && invitation !== null;
  const address = addressVisible && event.addressFull ? event.addressFull : null;
  const publicPlace = [event.locationName, event.addressCity].filter(Boolean).join(', ');
  const theme = getTheme(event.themeSlug);

  return {
    mode,
    isPreview: false,
    key: createHash('sha256').update(`invite-key:${event.id}`).digest('base64url').slice(0, 12),
    event: {
      title: event.title,
      hostLine: event.hostLine,
      descriptionHtml: renderDescription(event.description),
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt?.toISOString() ?? null,
      timezone: event.timezone,
      locationName: event.locationName,
      city: event.addressCity,
      address,
      mapUrl: address ? (event.mapUrl ?? mapSearchUrl(address)) : null,
      coverImage: null,
      rsvpDeadline: event.rsvpDeadline?.toISOString() ?? null,
      status: event.status,
      isOver: isEventOver(event, now),
      knobs: theme ? parseKnobs(theme.knobs, event.themeKnobs) : {},
    },
    guest: addressVisible
      ? { publicName: invitation.publicName, maxPartySize: invitation.maxPartySize }
      : null,
    rsvp: addressVisible ? rsvp : null,
    rsvpOpen: rsvpIsOpen(event, now),
    addressVisible,
    openLink:
      mode === 'open' ? { maxPartySize: event.openLinkMaxPartySize, turnstileSiteKey } : null,
    justJoined: addressVisible && justJoined,
    guestList: event.showGuestList ? guestList : null,
    calendar: {
      icsUrl: addressVisible ? `/i/${invitation.token}/calendar.ics` : null,
      googleUrl: googleCalendarUrl({
        title: event.title,
        description: event.hostLine,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        location: address ?? publicPlace,
      }),
    },
  };
}
