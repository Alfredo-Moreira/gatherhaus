import { describe, expect, it } from 'vitest';
import { fieldErrors, rsvpInputSchema } from './rsvp-schema';

const personal = rsvpInputSchema({ maxPartySize: 4, needsName: false });

describe('rsvpInputSchema', () => {
  it('stores no party for a no', () => {
    const parsed = personal.parse({ status: 'no', partySize: 3, dietary: ' ', note: '' });
    expect(parsed).toEqual({ status: 'no', partySize: 0, dietary: '', note: '', name: '' });
  });

  it('needs at least one person for yes and maybe, and no more than the invite allows', () => {
    const none = personal.safeParse({ status: 'yes', partySize: 0 });
    expect(none.success).toBe(false);
    if (!none.success) expect(fieldErrors(none.error).partySize).toBeTruthy();
    expect(personal.safeParse({ status: 'maybe', partySize: 5 }).success).toBe(false);
    expect(personal.safeParse({ status: 'maybe', partySize: 4 }).success).toBe(true);
  });

  it('requires a name on open links and drops it on personal ones', () => {
    const open = rsvpInputSchema({ maxPartySize: 2, needsName: true });
    expect(open.safeParse({ status: 'yes', partySize: 1, name: '  ' }).success).toBe(false);
    expect(open.parse({ status: 'yes', partySize: 1, name: ' Lena ' }).name).toBe('Lena');
    expect(personal.parse({ status: 'yes', partySize: 1, name: 'Mallory' }).name).toBe('');
  });

  it('limits free text', () => {
    expect(personal.safeParse({ status: 'yes', partySize: 1, note: 'x'.repeat(501) }).success).toBe(
      false,
    );
    expect(
      personal.safeParse({ status: 'yes', partySize: 1, dietary: 'x'.repeat(201) }).success,
    ).toBe(false);
  });
});
