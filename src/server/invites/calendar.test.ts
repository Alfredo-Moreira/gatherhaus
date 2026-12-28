import { describe, expect, it } from 'vitest';
import { googleCalendarUrl, icsFile } from './calendar';

const event = {
  title: 'Supper; with friends, and more',
  description: 'Line one\nLine two',
  startsAt: new Date('2026-12-21T23:00:00Z'),
  endsAt: null,
  location: 'Maplewood, NJ',
};

describe('calendar links', () => {
  it('builds a Google Calendar link in UTC, three hours long without an end', () => {
    const url = new URL(googleCalendarUrl(event));
    expect(url.searchParams.get('dates')).toBe('20261221T230000Z/20261222T020000Z');
    expect(url.searchParams.get('location')).toBe('Maplewood, NJ');
  });

  it('writes an .ics file with escaped text and folded lines', () => {
    const ics = icsFile(
      { ...event, uid: 'abc@gatherhaus', url: 'https://gather.example/i/' + 'x'.repeat(80) },
      new Date('2026-12-05T00:00:00Z'),
    );
    expect(ics).toContain(String.raw`SUMMARY:Supper\; with friends\, and more` + '\r\n');
    expect(ics).toContain('DESCRIPTION:Line one\\nLine two\r\n');
    expect(ics).toContain('DTSTART:20261221T230000Z');
    for (const line of ics.split('\r\n'))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
