# 0009. Invites are delivered through the host's share sheet

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner, with input from the primary host

## Context and problem statement

How do invites reach guests? The app could send email or SMS, or the host could send links herself.

## Decision drivers

- Guests live in WhatsApp and iMessage, not email.
- Mail sent from a home IP or a fresh domain risks the spam folder. SMS costs money and needs US A2P 10DLC registration.
- A personal message from the host gets read. A system email might not.
- MVP simplicity.

## Considered options

1. **The host shares links herself through the native share sheet**
2. The app sends email
3. The app sends SMS
4. Share links by default, with optional email

## Decision outcome

Chosen option: **share sheet**. The host dashboard uses the Web Share API (`navigator.share`), which Android Chrome and the installed PWA support:
- **Send invite:** tapping a guest opens the share sheet with the event's `share_message_template` (e.g. "Hi {name}! You're invited to {title} 🎉 {link}") filled in with their personal link.
- **Nudge queue:** "Remind pending" steps through each pending guest one at a time with a reminder template. Web Share sends one payload at a time, so nudges can't be sent in bulk.
- **Fallback:** copy to clipboard when `navigator.share` isn't available, e.g. on desktop.
- **Link previews:** themed OG images make the pasted link look like an invite.

### Consequences

- **Good:** no email or SMS infrastructure, no deliverability problems, and messages feel personal.
- **Bad:** sending to 30 households takes 30 taps. The nudge queue keeps it quick.
- **Bad:** there's no "delivered" receipt. "Opened" (from the client beacon) is the closest signal.

## More information

Email invites are a future iteration behind a `Mailer` interface ([PRD](../../product/prd.md#future-iterations)).
