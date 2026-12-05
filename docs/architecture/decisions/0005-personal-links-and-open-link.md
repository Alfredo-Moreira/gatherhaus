# 0005. Personal links per household plus an auto-accepted open link

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner, with input from the primary host

## Context and problem statement

Guests have no accounts. How are they identified so the host can track replies, guests can change their answer, and the address stays reasonably private, while still letting invites spread through group chats?

## Decision drivers

- No sign-up for guests, ever.
- The host wants to know who hasn't replied, and to nudge them.
- She sometimes wants a forwardable link ("bring friends", group chats).
- The home address shouldn't be visible to anyone who sees a forwarded link or a link preview.
- She invites the same people again and again.

## Considered options

1. Personal links only
2. One open link per event, where guests type their name
3. **Personal links plus an optional open link per event**

## Decision outcome

Chosen option: **personal links plus an optional open link**.

**Address book.** `contacts` are reusable households with a host-facing `name`, a guest-facing `public_name`, a default party size and tags. The host picks contacts for each event.

**Personal link.** `/i/<token>`: one `invitation` per contact per event, with a 128-bit random token and a party size cap. It shows the full address and lets the household RSVP and change it until the deadline. The host can regenerate the token.

**Open link.** `/o/<openToken>`: one per event and **off by default** until the host enables it.
- It shows the city only.
- An RSVP needs a name and passes Turnstile.
- RSVPs are **auto-accepted and flagged**: the server creates a `contact` (source `open_link`), an `invitation` (source `open_link`) and the `rsvp`, then redirects the guest to their new personal link, which shows the full address.

**Address visibility** is decided only in `buildInviteView()`. OG images never include the address.

### Consequences

- **Good:** full reply tracking, a nudge queue, and frictionless edits for guests.
- **Good:** the address book makes repeat events fast and allows RSVP history later.
- **Bad:** hiding the address on the open link only stops *passive* viewers. Anyone who RSVPs through it gets the address, because the host chose auto-accept over approval. Mitigations: Turnstile, rate limits, a party size cap, and the ability to turn off or rotate the link and delete open-link invitations. Revisit with an "approval required" mode if that becomes a problem.
- **Bad:** anyone holding a forwarded personal link can answer for that household. This is accepted, and the token can be regenerated.

## More information

The privacy controls are listed in [overview.md](../overview.md#security-and-privacy).
