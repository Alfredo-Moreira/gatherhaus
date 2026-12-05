import { describe, expect, it } from 'vitest';
import { buildSeed, devId } from './seed-data';

const now = new Date('2026-12-04T15:00:00Z');
const plan = buildSeed({ now, hostEmails: ['host@gatherhaus.dev', 'cohost@gatherhaus.dev'] });

describe('buildSeed', () => {
  it('is deterministic', () => {
    expect(
      buildSeed({ now, hostEmails: ['host@gatherhaus.dev', 'cohost@gatherhaus.dev'] }),
    ).toEqual(plan);
  });

  it('covers every starter theme and event state', () => {
    expect(new Set(plan.events.map((e) => e.themeSlug))).toEqual(
      new Set(['holiday-glow', 'birthday-bash', 'elegant-soiree', 'backyard-summer']),
    );
    expect(new Set(plan.events.map((e) => e.status))).toEqual(
      new Set(['draft', 'published', 'cancelled']),
    );
    expect(plan.events.some((e) => e.startsAt < now)).toBe(true); // over
    expect(
      plan.events.some((e) => e.startsAt > now && e.rsvpDeadline && e.rsvpDeadline < now),
    ).toBe(true); // deadline passed
    expect(plan.events.some((e) => e.openLinkEnabled)).toBe(true);
  });

  it('covers every RSVP state, including pending and open-link guests', () => {
    expect(new Set(plan.rsvps.map((r) => r.status))).toEqual(new Set(['yes', 'no', 'maybe']));
    const answered = new Set(plan.rsvps.map((r) => r.invitationId));
    expect(plan.invitations.some((i) => !answered.has(i.id!))).toBe(true);
    expect(plan.invitations.some((i) => i.source === 'open_link')).toBe(true);
  });

  it('keeps references and constraints consistent', () => {
    const contactIds = new Set(plan.contacts.map((c) => c.id));
    const eventIds = new Set(plan.events.map((e) => e.id));
    const invitations = new Map(plan.invitations.map((i) => [i.id, i]));
    for (const i of plan.invitations) {
      expect(contactIds.has(i.contactId)).toBe(true);
      expect(eventIds.has(i.eventId)).toBe(true);
    }
    for (const r of plan.rsvps) {
      const invitation = invitations.get(r.invitationId)!;
      expect(r.partySize).toBeLessThanOrEqual(invitation.maxPartySize);
      if (r.status === 'no') expect(r.partySize).toBe(0);
    }
    expect(new Set(plan.invitations.map((i) => i.token)).size).toBe(plan.invitations.length);
  });

  it('makes valid, stable UUIDs', () => {
    expect(devId('event/holiday')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(devId('event/holiday')).toBe(devId('event/holiday'));
  });
});
