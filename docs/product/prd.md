# Product requirements

**Status:** Draft for MVP (2026-12-04).

## Vision

Hosting at home should feel special from the first tap. gatherhaus lets the host make an invite that is a small event in itself: a themed, animated experience that sets the mood. She can send it from her phone in seconds and know who's coming without chasing anyone.

The theme library is the differentiator. It starts with four themes and grows with every party: she describes the vibe, the `/new-theme` skill builds it, and it's reusable from then on.

## Personas

| Persona | Who | Jobs to be done |
| --- | --- | --- |
| **Host** | The primary user. Plans the gatherings, uses an Android phone, cares a lot about look and feel, isn't technical | Create an event quickly. Pick a theme that matches the vibe. Send personal invites. Know the headcount and dietary needs. Nudge people who haven't replied |
| **Co-host / operator** | The owner. Same permissions as the host; also builds themes and runs the NAS | Turn the host's theme ideas into themes. Keep the site running |
| **Guest** | Friends and family on any phone. Opens a link from WhatsApp, iMessage, etc. No account, no app | See what, when and where at a glance. Reply in under 30 seconds. Change the answer later. Add it to the calendar |

## Product principles

1. **The invite is the experience, but it never gets in the way.** Flashy intros can be skipped, the RSVP is always within reach, and returning guests get a short intro.
2. **Zero friction for guests.** No accounts or downloads, and it works on a three-year-old Android phone over 4G.
3. **Themes are a growing library.** Each theme is a first-class, tested, reusable piece of work, not a one-off.
4. **Private by default.** Links are unguessable, nothing is indexed, and the address goes only to invited people.
5. **Ours to run.** It lives on the home NAS and is cheap and simple to operate.

## MVP user stories

### Host

| ID | Story |
| --- | --- |
| H1 | Sign in with Google. Only allowlisted emails get in |
| H2 | Keep an **address book** of households: name, public name shown to other guests, default party size, optional phone/email, notes, tags (e.g. "family", "work") |
| H3 | Create an event: title, host line ("Hosted by …"), description, start/end and timezone, location name, full address, public city, cover photo, RSVP deadline, theme and its knobs, "who's coming" toggle, open-link toggle, share-message template. Save as a draft |
| H4 | **Preview** the event in its theme on her phone, in every state (fresh invite, confirmed, deadline passed, cancelled, open link) before publishing |
| H5 | Add guests from the address book (search, filter by tag) and set the party size cap per invite |
| H6 | Publish, then send each personal link through the phone's **share sheet** with the templated message. Copy-link fallback |
| H7 | Turn on the event's **open link** and share it, e.g. in a group chat |
| H8 | Per-event dashboard: households and headcount for yes, plus maybe, no, pending, and opened but not replied. Guest list with notes, a dietary summary, and a badge for open-link RSVPs |
| H9 | **Nudge queue:** step through pending guests one at a time, each opening the share sheet with a reminder message |
| H10 | Record or change an RSVP on a guest's behalf, e.g. after a phone call |
| H11 | Get an **ntfy push** on every new or changed RSVP, which opens the event dashboard when tapped |
| H12 | Cancel an event (guests see a themed cancellation). Duplicate a past event |
| H13 | Browse the **theme gallery** with live previews |

### Guest

| ID | Story |
| --- | --- |
| G1 | Open a personal link and get the themed experience: title, date and time in the event's timezone, location with a map link, countdown, description, host line |
| G2 | RSVP **yes / no / maybe**, party size up to the cap, dietary/allergies, note to host. See a celebratory confirmation |
| G3 | Come back to the same link to see or change the RSVP until the deadline |
| G4 | Add to calendar (.ics download or Google Calendar link) |
| G5 | See who's coming, if the host enabled it |
| G6 | Tap to play the theme's music. It's always off by default |
| G7 | From an **open link**: see the event with only the city shown, RSVP with their name, then get their own personal link and the full address |
| G8 | See a rich, themed link preview in the chat app. It never contains the address |

### Quality targets

- A guest can finish an RSVP in under 30 seconds, intro included, and the intro can be skipped.
- LCP under 2.5 s on a mid-range Android over 4G. Animations hold 60 fps on that device.
- Works on Android Chrome and iOS Safari (last two major versions).
- Every theme has a reduced-motion path and AA text contrast, and all information is available as real text.

## Non-goals for the MVP

- Sending email or SMS. The host shares links herself.
- Guest accounts, payments or ticketing, public event discovery.
- Languages other than English.
- A self-serve theme editor for the host. Themes are made with `/new-theme`.
- Custom RSVP questions, automated reminders.
- Hosts outside our household (multi-tenant).

## Future iterations

Roughly in order of value:

1. **Custom RSVP questions** per event: typed questions (choice, text, number) rendered through invite-kit so every theme supports them.
2. **Email invites**, behind a `Mailer` interface like BusGuardian's.
3. **Automated reminders**, e.g. a push to the host: "3 households haven't replied, deadline is tomorrow".
4. **Event updates/announcements** shown on the invite ("Parking moved to the side street").
5. **Guestbook or photo wall** after the event.
6. **Potluck / sign-up slots.**
7. **Recurring events** (e.g. a monthly game night) and duplicate-with-same-guests.
8. More co-hosts, Portuguese, an in-app theme request form, a custom domain, SMS.

## Decision log

From the grilling session on 2026-12-04. The ADRs record the reasoning behind each decision.

| Area | Decision | ADR |
| --- | --- | --- |
| Delivery | The host shares links through the native share sheet. No email or SMS in the MVP | [0009](../architecture/decisions/0009-share-sheet-delivery.md) |
| Guest identity | Personal tokenized link per household, plus an optional open link per event. Open-link RSVPs are auto-accepted, flagged, added to the address book and given a personal link | [0005](../architecture/decisions/0005-personal-links-and-open-link.md) |
| Guest storage | Reusable address book of households, picked per event | [0005](../architecture/decisions/0005-personal-links-and-open-link.md) |
| Hosts | Both of us, Google sign-in with an email allowlist | [0006](../architecture/decisions/0006-google-oauth-allowlist.md) |
| RSVP fields | Yes/No/Maybe, party size (capped per invite), dietary/allergies, note to host. Editable until the deadline | — |
| Invite features | Add-to-calendar, map link, RSVP deadline, "who's coming" toggle, theme music (tap to play), address hidden on open links (city only), live countdown | [0005](../architecture/decisions/0005-personal-links-and-open-link.md) |
| Host notifications | Self-hosted ntfy on the NAS. Both phones are Android | [0007](../architecture/decisions/0007-ntfy-host-notifications.md) |
| Language | English only | — |
| Theme model | Themes are code and own the full guest experience. Events supply content and typed knobs | [0004](../architecture/decisions/0004-code-themes-own-the-experience.md) |
| Theme visuals | Code plus AI-generated art (OpenArt/Runway) and music (Suno), committed with provenance | [0008](../architecture/decisions/0008-ai-generated-theme-assets.md) |
| Theme intake | The host describes the idea, the owner runs `/new-theme`, and she reviews a preview link | [0004](../architecture/decisions/0004-code-themes-own-the-experience.md) |
| Starter themes | Holiday/Winter, Birthday Bash, Elegant Soirée, Backyard Summer | — |
| Host UI | A small gatherhaus brand of its own. Mobile-first PWA with tasteful motion. Previews show the real theme | — |
| Stack | Next.js + Tailwind v4 + Drizzle + Postgres 16. Themes may use Motion, GSAP and R3F | [0002](../architecture/decisions/0002-nextjs-drizzle-postgres.md) |
| Hosting | `gather.moreiralabs.org` via Cloudflare Tunnel → Zoraxy → `gatherhaus-app:3100`. `PUBLIC_ORIGIN` is configurable | [0003](../architecture/decisions/0003-self-host-on-nas.md) |
| Backups | Nightly pg_dump and uploads archive to a NAS volume, 14-day retention. Offsite copy is a follow-up | [0003](../architecture/decisions/0003-self-host-on-nas.md) |
| Timeline | No hard date. Get the theme system and the skill right | — |

## Glossary

| Term | Meaning |
| --- | --- |
| **Event** | A gathering with a date, a place and a theme |
| **Contact / household** | An address-book entry: the unit that gets invited and RSVPs, e.g. "The Silvas" with party size 4 |
| **Invitation** | A contact invited to an event. It owns a personal token and a party-size cap |
| **Personal link** | `/i/<token>`: shows the full address and lets that household RSVP and change it |
| **Open link** | `/o/<openToken>`: one per event, forwardable, city only. Anyone can RSVP by name |
| **RSVP** | An invitation's answer: status, party size, dietary, note |
| **Theme** | A code package that renders the whole guest experience for an event |
| **Knob** | A typed, per-event setting a theme exposes (e.g. accent color, intro on/off) |
| **invite-kit** | The shared headless hooks and components themes build on (`useInvite`, `useRsvp`, …) |
| **fx** | Reusable visual effects in `src/invite-kit/fx/` (confetti, particles, text splitting, …) |
| **InviteView** | The privacy-filtered, serialized data a theme receives. It's the only data a theme can see |
