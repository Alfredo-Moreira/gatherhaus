# Host app design

**Status:** In progress (2026-12-05). Brand: [brand.md](brand.md).

The host app is where the primary host spends her time: creating events, sending invites, watching replies come in. Guests see the flashy theme. She sees a **polished, calm, quick tool** that's a pleasure to use with one hand, with motion that informs and an occasional small celebration.

## Principles

1. **Phone first, one hand.** Bottom navigation, primary actions in thumb reach, 44 px or larger targets. Desktop works too, but it's secondary.
2. **The theme is the star.** The host UI stays neutral so event previews and theme thumbnails stand out.
3. **Motion explains.**
   - Shared-element transitions from event card to event detail
   - Number tickers when counts change
   - Optimistic updates
   - Short (150–300 ms) UI transitions, springs for drag
   - Respects reduced motion
4. **Celebrate small wins, tastefully:** the first RSVP, everyone replied, the event is today.
5. **No dead ends.** Every empty state explains the next step, e.g. "No guests yet. Add from your address book."

## Brand

**The house at dusk.** Every event is a window lit in its theme's color, and the next gathering is the big lit window on the home screen. Palette, type (Jost), mark and motion rules are in [brand.md](brand.md).

## Built so far

- **Events home (`/host`):**
  - the next published gathering as the hero window, with headcount, countdown, RSVP bar, and a line saying who hasn't replied
  - "Coming up" (drafts and cancelled included, shown by their window light)
  - "Past gatherings"
- **Event page (`/host/events/[id]`), read-only for now:**
  - details, headcount and RSVP bar
  - food notes from every guest who's coming or might come
  - guests grouped as coming, maybe, can't make it, and waiting. Waiting guests show whether the invite was sent and opened.
- Editing, sharing and the nudge queue come in M1.

## Navigation

```
Bottom nav: Events · Contacts · Themes · Settings
```

| Screen | Contents |
| --- | --- |
| **Events (home)** | Upcoming events as cards: theme thumbnail, date, RSVP progress ring (yes/maybe/no/pending), headcount. Then past events. "New event" floating button |
| **Event detail** | Tabs: **Overview** (counts, headcount, dietary summary, latest replies feed), **Guests** (list with status chips, sent/opened markers, open-link badge, tap to edit or share), **Share** (personal links, open link toggle and copy, nudge queue), **Edit** |
| **Event editor** | Stepper: Basics → When & where → Theme & knobs (live preview pane / full-screen preview) → Guests → Review & publish. Drafts save automatically |
| **Contacts** | Searchable address book, tag filters, quick add. Contact detail shows RSVP history across events |
| **Themes** | Gallery of stable themes with animated live previews, occasion filters, "use this theme". Draft themes are labelled |
| **Settings** | Signed-in account, ntfy setup instructions, sign out |

## Key flows

### Create and send (target: under 3 minutes)
1. Tap "New event" and enter the basics.
2. Set date, time and place. City is filled from the address and can be edited.
3. Pick a theme: a gallery carousel with live previews, plus knobs generated from the manifest and a live preview.
4. Add guests from contacts (search, multi-select, select by tag). Party size defaults per contact.
5. Review, then publish.
6. On the Share tab, tap each guest to open the share sheet. `navigator.share` resolving sets `invitations.last_shared_at`, which shows a "Sent" chip.

### Nudge queue
"Remind pending (7)" opens a full-screen stepper. It shows one guest at a time with the reminder message prefilled. Share → the next guest slides in. She can skip. Progress is shown at the top.

### Phone RSVP
In Guests, tap a guest → "Record RSVP" → the same fields as the guest form. It's stored with `responded_via = 'host'`.

### Notifications
An ntfy push opens `/host/events/<id>`, which highlights the new reply with a brief glow in the feed.

## Dashboard numbers

| Metric | Definition |
| --- | --- |
| Coming | Households with `yes` · headcount = sum of `party_size` |
| Maybe | Households with `maybe` · headcount |
| Not coming | Households with `no` |
| Pending | Invitations with no RSVP. Sub-chips: not sent, sent, opened |
| Dietary | Every non-empty dietary note from `yes`/`maybe`, grouped by household |

## PWA

- Web app manifest (standalone, theme color, maskable icons) so it can be installed on Android.
- No offline mode in the MVP. A minimal service worker only for installability and caching the app shell.
- Push comes from ntfy, not Web Push ([ADR-0007](../architecture/decisions/0007-ntfy-host-notifications.md)).

## Accessibility

- AA contrast in both color schemes. Visible focus. Every action works without gestures.
- Status is never shown by color alone: chips have icons and text.
