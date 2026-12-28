# Theme system

**Status:** Accepted, runtime built (2026-12-05). The contract test suite is still to come (see [Testing](#testing)). Decision: [ADR-0004](../architecture/decisions/0004-code-themes-own-the-experience.md).

A **theme** is a code package that renders the whole guest experience for an event. It decides structure, pacing, typography, motion, imagery and sound. The platform guarantees the basics (data, privacy, RSVP writes, accessibility checks) through **invite-kit** and the **contract tests**. Everything else belongs to the theme.

```mermaid
flowchart LR
    page["/i/[token] page<br/>(server)"] -- "buildInviteView()" --> view[InviteView DTO<br/>privacy-filtered]
    view --> prov[InviteProvider]
    prov --> exp["themes/&lt;slug&gt;/Experience<br/>(client, lazy chunk)"]
    exp -- "useInvite() · useRsvp() · fx" --> kit[invite-kit]
    kit -- Server Action --> rsvp[(submitRsvp)]
```

## Folder layout

```
src/themes/<slug>/
  manifest.ts         metadata, palette, fonts, knobs schema, audio, defaults
  Experience.tsx      'use client'. Default export, renders the whole page
  og.tsx              1200×630 link-preview image (next/og)
  fonts.ts            next/font declarations (self-hosted, no runtime Google requests)
  components/         theme-private components
  assets/
    images/           .avif / .webp (+ .png only for OG if needed)
    audio/            loop.mp3 (+ loop.ogg)
    video/            loop.webm + loop.mp4 (optional)
    provenance.json   one entry per generated or sourced asset
  README.md           brief, signature moment, knobs, provenance summary, changelog
```

`src/themes/_template/` is the scaffold `/new-theme` copies: the smallest complete theme, every state and no styling. `src/themes/_fixtures/` builds a sample `InviteView` for each [required state](#required-states), using the theme's own `sample` content.

## Manifest

```ts
// src/themes/holiday-glow/manifest.ts
// Import from '@/invite-kit/theme', not the '@/invite-kit' barrel: server code reads manifests.
import { defineTheme, knob } from '@/invite-kit/theme'

export default defineTheme({
  slug: 'holiday-glow',
  name: 'Holiday Glow',
  description: 'Snow drifting over a warm window, fairy lights flicker on as you scroll.',
  occasions: ['holiday', 'winter', 'dinner'],
  status: 'stable',            // 'draft' themes only appear in previews, not in the host's picker
  version: 1,
  palette: { bg: '#0f1a2b', fg: '#fdf6e9', accent: '#e8b04a', muted: '#7d8ba1' },
  knobs: {
    accentColor: knob.color({ label: 'Accent color', default: '#e8b04a' }),
    snow: knob.choice({ label: 'Snowfall', options: ['none', 'gentle', 'blizzard'], default: 'gentle' }),
    intro: knob.toggle({ label: 'Play opening animation', default: true }),
    tagline: knob.text({ label: 'Tagline', max: 60, default: 'Come in from the cold' }),
  },
  audio: { src: './assets/audio/loop.mp3', title: 'Fireside Waltz' },   // or null
  coverPhoto: 'optional',      // 'required' | 'optional' | 'unused'
  // Sample content for previews and fixtures, so a birthday theme previews with a birthday.
  sample: { title: 'Holiday Glow Dinner', hostLine: 'Hosted by Ana & Miguel', description: '…', knobs: {} },
  // Optional: the page color behind the theme when a knob changes it (overscroll). Defaults to palette.bg.
  pageColor: (knobs) => '#0a1328',
})
```

`palette.accent` is also the color the host app lights the event's window with ([brand](../design/brand.md)).

- `knob.*` helpers wrap zod schemas and carry UI metadata. The host's event form is **generated** from `knobs`, and saved `theme_knobs` are validated with the same schema.
- Knob types: `color`, `toggle`, `choice`, `text` (with `max`), `number` (with `min`/`max`), `image` (an uploaded media id). New knob types are added to invite-kit, never invented inside one theme.
- When a theme adds a knob later, it must have a default so older events keep working.

## InviteView: what a theme can see

```ts
type InviteView = {
  mode: 'personal' | 'open'        // open = the event's shared link: city only, name field, bot check
  isPreview: boolean               // fixtures in /themes/[slug]/preview: RSVPs are simulated
  key: string                      // opaque and stable per event: keys per-device memory (intro seen)
  event: {
    title: string; hostLine: string; descriptionHtml: string   // sanitized
    startsAt: string; endsAt: string | null; timezone: string   // ISO + IANA
    locationName: string; city: string
    address: string | null        // null unless addressVisible
    mapUrl: string | null         // null unless addressVisible
    coverImage: { src: string; width: number; height: number; alt: string } | null
    rsvpDeadline: string | null
    status: 'published' | 'cancelled'
    isOver: boolean
    knobs: Record<string, unknown>  // already validated and defaulted
  }
  guest: { publicName: string; maxPartySize: number } | null   // null on open link
  rsvp: { status: 'yes' | 'no' | 'maybe'; partySize: number; dietary: string; note: string } | null
  rsvpOpen: boolean                // false after the deadline, when cancelled or over
  addressVisible: boolean
  openLink: { maxPartySize: number; turnstileSiteKey: string | null } | null   // open links only
  justJoined: boolean              // arrived from an open-link RSVP: show "save this link"
  guestList: { publicName: string; partySize: number }[] | null  // null when disabled
  calendar: { icsUrl: string | null; googleUrl: string }
}
```

`buildInviteView()` in `src/server/invites/` is the **only** place that decides what goes into this object.

## invite-kit API

Themes build on these primitives. They're headless (logic and state, no visuals) unless noted.

| API | Purpose |
| --- | --- |
| `useInvite()` | Returns the `InviteView` |
| `useKnobs<typeof manifest.knobs>()` | The event's knob values, typed by the manifest |
| `useRsvp()` | `{ rsvp, showForm, canEdit, rsvpOpen, editing, startEditing, cancelEditing, isSubmitting, error, savedCount }`. Works for personal links, open links (incl. the Turnstile token) and previews (simulated) |
| `useRsvpSaved(handler)` | Calls `handler(answer)` each time the guest saves. **Celebrations hang off this**, not off effects watching state |
| `<RsvpForm>` | Headless render-prop form: `status`/`setStatus`, `partySize` with `min`/`max`, `dietary`/`note`/`name` fields (`inputProps` to spread, `error`, `errorId`), `formError`, `isEditing`, `cancel`. The theme renders every pixel |
| `<TurnstileSlot>` | Where the Turnstile widget goes on open links. Renders nothing on personal links and a placeholder in previews |
| `useCountdown(target)` | `{ days, hours, minutes, seconds, isPast }`, or null before mount (the server's clock isn't the guest's). Ticks once per second, pauses when the tab is hidden |
| `useEventTime()` | Formatted strings in the event's timezone: `dateLine` ("Saturday, December 20"), `time` ("7 PM"), `timeRange` ("7 – 11 PM"), `short`, `full`, `deadline`, … |
| `useCalendar()` | `{ icsUrl, googleUrl }`. `icsUrl` is null on open links and previews |
| `useMapLink()` | The map URL, or `null` when the address is hidden |
| `useGuestList()` | Who's coming, or `null` |
| `useReducedMotion()` | The guest's reduce-motion setting (false on the server; pair motion with `motion-reduce:` CSS) |
| `useIntro(knobs.intro)` | `{ plan, done, finish }`. `plan` is `pending` (before hydration), `full` (first visit), `short` (return visit), or `none` (reduced motion or the knob is off). Call `finish()` when the intro ends or is skipped |
| `useHydrated()` | False on the server and during hydration |
| `useThemeAudio(src)` / `<AudioToggle>` | Not built yet: arrives with the first theme that has music |
| `useOpenBeacon()` | Built into the provider: records the open after hydration. Themes never touch it |
| `fx/*` | Shared effects: `Particles` (snow, fireflies, gold dust, embers; `burst` stirs them), `Confetti` (corners, top or middle; fired by `fireKey`), `useCanvasLoop`. The index in `src/invite-kit/fx/index.ts` lists who uses what |

## Required states

A theme must render each of these. Each one has a fixture, and the contract tests visit all of them.

| State | Fixture | Must show |
| --- | --- | --- |
| Fresh personal invite | `fresh` | Title, host line, date/time, location + map link, countdown, RSVP form reachable |
| Confirmed yes | `confirmed-yes` | Celebratory confirmation, summary of the answer, "change RSVP", add to calendar |
| Confirmed no / maybe | `confirmed-no`, `confirmed-maybe` | Warm, non-celebratory acknowledgement and "change RSVP" |
| Editing | `editing` | Form prefilled with the current answer |
| Deadline passed | `deadline-passed` | Event details. The current answer, if any, is read-only, with "contact the host" copy |
| Cancelled | `cancelled` | Themed cancellation message. No RSVP form |
| Event over | `over` | A "thanks for coming" or "hope to see you next time" state |
| Open link | `open-link` | City only (no address and no map link), name field, Turnstile slot |
| Open link, just joined | `open-joined` | "Save this link" moment after the redirect to the personal link |
| Guest list on | `guest-list` | "Who's coming" rendered |
| Long content | `long-text` | 60-character title, long description and host line without layout breakage |
| Reduced motion | any fixture + `prefers-reduced-motion` | All content within 1 s, no large motion, only crossfades and opacity |

## UX rules every theme follows

1. **RSVP is always within reach.** It takes at most one tap or scroll from any point after the intro. An intro can't last more than 6 s before the content shows, and it can always be skipped (tap, key or scroll).
2. **Returning guests get a short intro** (`useIntro`), because people coming back to change an RSVP shouldn't sit through the envelope again.
3. **All information is real text.** It's never baked into an image or canvas, so screen readers, translation and copy-paste work.
4. **Audio is off by default**, with a visible toggle. Nothing plays automatically.
5. **Mobile first.** It's designed at 390×844 and 412×915 and also verified at 1440×900. Touch targets are at least 44 px.
6. **Contrast is AA** for all text over any background frame, including during animation at rest positions.
7. **Dates and times** come from `useEventTime()` and are never formatted by hand.

## Motion guidelines

- **Tools:** CSS/WAAPI for simple effects. Motion for layout and gesture-driven animation. GSAP (+ ScrollTrigger, SplitText, etc.) for timelines and scroll choreography. React Three Fiber + drei for 3D. Theme code imports these directly, so they split per theme.
- **Animate cheap properties.** Animate `transform` and `opacity`. Avoid animating layout properties and large `filter`/`backdrop-filter` areas on mobile.
- **Pause off-screen and in hidden tabs:** particles, WebGL loops, countdown ticks.
- **WebGL themes** lazy-load the canvas after the first meaningful paint and provide a static or CSS fallback for no WebGL, low-power devices, `saveData` or reduced motion.
- **Reduced motion** swaps motion for crossfades. It's still beautiful, just still.
- Review with the `review-animations` / `animation-performance` skills as part of `/new-theme`.

## Budgets

| Budget | Limit |
| --- | --- |
| Theme JS (gzip, excluding the shared runtime) | ≤ 250 KB for CSS/Motion/GSAP themes. WebGL themes ≤ 250 KB before the canvas loads, ≤ 600 KB total |
| LCP (mid-range Android, 4G throttling) | < 2.5 s |
| CLS | < 0.05 |
| Images | AVIF (WebP fallback), responsive widths, ≤ 400 KB for the largest hero |
| Music | ≤ 1.5 MB (about 60–90 s, 128 kbps loop) |
| Video loop | ≤ 3 MB, ≤ 8 s, muted, `playsinline`, poster frame |
| Total theme assets | About 6 MB |
| Frame rate | No long tasks over 50 ms during the intro on the reference device. Aim for 60 fps |

The contract tests enforce JS and asset sizes. LCP and FPS are checked by `/new-theme` with Playwright tracing on a throttled mobile profile.

## Assets and provenance

Every file in `assets/` that wasn't written by hand gets an entry in `assets/provenance.json`:

```json
[
  {
    "file": "images/window-frost.avif",
    "tool": "openart",
    "model": "<model id>",
    "prompt": "frosted cottage window at night, warm interior glow, painterly, no text",
    "sourceId": "<creation id>",
    "createdAt": "2026-12-10",
    "postProcess": "runway background removal; sharp → avif q55, widths 640/1080/1600"
  }
]
```

The theme README has a short human-readable summary. More detail in [ADR-0008](../architecture/decisions/0008-ai-generated-theme-assets.md).

## OG image

`og.tsx` exports a function that takes `{ title, hostLine, dateLabel, city, guestName? }` and returns JSX for `next/og`'s `ImageResponse`, at 1200×630 using the theme's palette, fonts and one key art asset. It **never** includes the address. It should still read well when chat apps crop it to a square.

## Registry and lifecycle

`src/themes/registry.ts` maps slug → manifest. It is server-safe (knob validation, the host app's window colors). `src/themes/experiences.tsx` maps slug → `lazy(() => import('./<slug>/Experience'))`, so each theme is its own chunk. `registry.test.ts` checks that every theme folder is in both, under its own slug, that knob defaults and sample knobs pass their schemas, and that every fixture builds with the address only where it belongs.

Every theme's fonts are reachable from the invite route, so theme fonts are declared with `preload: false`; otherwise each guest would download every theme's fonts.

| Status | Visible to host | Usable on published events |
| --- | --- | --- |
| `draft` | Preview and gallery only (labelled "Draft") | No |
| `stable` | Yes | Yes |
| `retired` | No (existing events keep rendering) | Existing only |

**Versioning rule:** a theme used by an upcoming published event only gets backward-compatible changes: new knobs need defaults, and no required asset is removed. Anything else gets forked to `<slug>-v2`. Because `/new-theme` knows the registry, it checks this before editing a theme.

## Preview

`/themes/[slug]/preview?state=<fixture>&knobs=<base64 json>` renders a theme against fixtures with no database. Hosts need to be signed in. It's open in development and reachable over the LAN from the dev server, so the host can look at it on her phone.

- A bar at the bottom switches theme, state and choice/toggle knobs (full page loads, so intros replay). `chrome=0` hides it.
- `/dev` links every theme × state.
- The **gallery** (`/host/themes`) shows each stable theme in an iframe.
- The **event editor** shows the event's real content in its chosen theme.

## Testing

**Not built yet.** Until it is, `registry.test.ts` covers the registry and fixtures, and `make theme-shots theme=<slug> [motion=1]` captures every state (console errors fail it) for review.

`pnpm test:themes [--theme <slug>]` will run the **contract suite** (Playwright + axe-core) for every theme × every fixture at mobile and desktop sizes, with reduced motion on and off:

1. The page renders with no console errors and no failed requests.
2. Required text is present: the title, `useEventTime()` output, and the city. The address appears only where `addressVisible`.
3. **Open-link HTML and the RSVP payload contain no full-address string**, checked against the raw response as well as the DOM.
4. The RSVP form can be reached and submitted **with the keyboard only** (against a mocked action), and the confirmation state appears.
5. The intro can be skipped, and the content is visible within 6 s (1 s with reduced motion).
6. No serious or critical axe violations. Text contrast is AA at rest.
7. Audio isn't playing after load.
8. The JS chunk and asset sizes are within [budget](#budgets).
9. Screenshots of every state are saved to `test-results/themes/<slug>/` for review. Visual diffs are informational, not gating.
