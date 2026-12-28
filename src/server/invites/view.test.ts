import { describe, expect, it } from 'vitest';
import type { events } from '../db/schema';
import { buildInviteView, rsvpIsOpen } from './view';

type EventRecord = typeof events.$inferSelect;

const now = new Date('2026-12-05T12:00:00Z');
const ADDRESS = '48 Juniper Lane, Maplewood, NJ 07040';

function event(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: '7d0c0a49-5d8e-4a57-9a43-0b1a2c3d4e5f',
    title: 'Holiday Glow Dinner',
    hostLine: 'Hosted by Ana & Miguel',
    description: 'Come **hungry**.',
    startsAt: new Date('2026-12-21T23:00:00Z'),
    endsAt: new Date('2026-12-22T03:00:00Z'),
    timezone: 'America/New_York',
    locationName: 'Our place',
    addressFull: ADDRESS,
    addressCity: 'Maplewood, NJ',
    mapUrl: null,
    coverMediaId: null,
    rsvpDeadline: new Date('2026-12-15T23:00:00Z'),
    themeSlug: 'holiday-glow',
    themeKnobs: { snow: 'blizzard', accentColor: 'not-a-color', extra: 'dropped' },
    showGuestList: true,
    openLinkEnabled: true,
    openLinkToken: 'A'.repeat(22),
    openLinkMaxPartySize: 2,
    shareMessageTemplate: '',
    status: 'published',
    createdBy: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const invitation = { token: 'B'.repeat(22), publicName: 'The Silvas', maxPartySize: 4 };
const guestList = [{ publicName: 'Ana & Rui', partySize: 2 }];
const rsvp = { status: 'yes' as const, partySize: 3, dietary: '', note: '' };

describe('buildInviteView', () => {
  it('gives a personal link the full address, map and calendar file', () => {
    const view = buildInviteView({
      mode: 'personal',
      event: event(),
      invitation,
      rsvp,
      guestList,
      now,
    });
    expect(view.addressVisible).toBe(true);
    expect(view.event.address).toBe(ADDRESS);
    expect(view.event.mapUrl).toContain('Juniper');
    expect(view.calendar.icsUrl).toBe(`/i/${invitation.token}/calendar.ics`);
    expect(view.guest).toEqual({ publicName: 'The Silvas', maxPartySize: 4 });
    expect(view.rsvp).toEqual(rsvp);
  });

  it('never puts the full address anywhere in an open-link view', () => {
    const view = buildInviteView({
      mode: 'open',
      event: event(),
      invitation: null,
      rsvp: null,
      guestList,
      now,
    });
    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain('Juniper');
    expect(view.event.address).toBeNull();
    expect(view.event.mapUrl).toBeNull();
    expect(view.calendar.icsUrl).toBeNull();
    expect(view.calendar.googleUrl).toContain(encodeURIComponent('Maplewood').slice(0, 5));
    expect(view.openLink).toEqual({ maxPartySize: 2, turnstileSiteKey: null });
  });

  it('validates knobs against the theme, keeping good values and defaulting the rest', () => {
    const view = buildInviteView({
      mode: 'personal',
      event: event(),
      invitation,
      rsvp,
      guestList,
      now,
    });
    expect(view.event.knobs).toEqual({
      accentColor: '#f0b44c',
      snow: 'blizzard',
      tagline: 'Come in from the cold',
      intro: true,
    });
  });

  it('hides the guest list when the event does not show it', () => {
    const view = buildInviteView({
      mode: 'personal',
      event: event({ showGuestList: false }),
      invitation,
      rsvp,
      guestList,
      now,
    });
    expect(view.guestList).toBeNull();
  });

  it('renders the description as escaped HTML', () => {
    const view = buildInviteView({
      mode: 'personal',
      event: event({ description: '<script>x</script> **bold**' }),
      invitation,
      rsvp,
      guestList,
      now,
    });
    expect(view.event.descriptionHtml).toBe(
      '<p>&lt;script&gt;x&lt;/script&gt; <strong>bold</strong></p>',
    );
  });

  it('refuses drafts', () => {
    expect(() =>
      buildInviteView({
        mode: 'personal',
        event: event({ status: 'draft' }),
        invitation,
        rsvp,
        guestList,
        now,
      }),
    ).toThrow();
  });
});

describe('rsvpIsOpen', () => {
  it('closes after the deadline, when cancelled, and once the event is over', () => {
    expect(rsvpIsOpen(event(), now)).toBe(true);
    expect(rsvpIsOpen(event({ rsvpDeadline: new Date('2026-12-01T00:00:00Z') }), now)).toBe(false);
    expect(rsvpIsOpen(event({ status: 'cancelled' }), now)).toBe(false);
    expect(
      rsvpIsOpen(
        event({ startsAt: new Date('2026-11-01T00:00:00Z'), endsAt: null, rsvpDeadline: null }),
        now,
      ),
    ).toBe(false);
    expect(rsvpIsOpen(event({ rsvpDeadline: null }), now)).toBe(true);
  });
});
