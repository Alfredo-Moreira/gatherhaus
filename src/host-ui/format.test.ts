import { describe, expect, it } from 'vitest';
import { dayTile, eventDateLine, relativeDay } from './format';

const tz = 'America/New_York';

describe('eventDateLine', () => {
  // ICU puts a narrow no-break space before AM/PM, which keeps "6 PM" on one line.
  it('writes the date and time in the event timezone, dropping :00', () => {
    expect(eventDateLine(new Date('2026-12-20T23:00:00Z'), tz)).toBe(
      'Sunday, December 20 at 6\u202fPM',
    );
    expect(eventDateLine(new Date('2026-12-20T23:30:00Z'), tz)).toBe(
      'Sunday, December 20 at 6:30\u202fPM',
    );
  });
});

describe('dayTile', () => {
  it('uses the event timezone, not UTC', () => {
    // 03:00 UTC on the 21st is still the 20th in New York.
    expect(dayTile(new Date('2026-12-21T03:00:00Z'), tz)).toEqual({ day: '20', month: 'Dec' });
  });
});

describe('relativeDay', () => {
  const now = new Date('2026-12-05T15:00:00Z');
  it('counts calendar days in the event timezone', () => {
    expect(relativeDay(new Date('2026-12-05T23:00:00Z'), tz, now)).toBe('today');
    expect(relativeDay(new Date('2026-12-06T23:00:00Z'), tz, now)).toBe('tomorrow');
    expect(relativeDay(new Date('2026-12-09T23:00:00Z'), tz, now)).toBe('in 4 days');
    expect(relativeDay(new Date('2026-12-30T23:00:00Z'), tz, now)).toBe('in 4 weeks');
    expect(relativeDay(new Date('2026-11-15T23:00:00Z'), tz, now)).toBe('3 weeks ago');
  });
});
