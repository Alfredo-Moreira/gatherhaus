# Architecture overview

**Status:** Proposed (2026-12-04). Decisions are in the [ADRs](decisions/README.md).

## Topology

```mermaid
flowchart LR
    guest([Guest phone]) -- HTTPS --> cf[Cloudflare edge<br/>TLS, WAF rate rule, Turnstile]
    host([Host phone · PWA]) -- HTTPS --> cf
    cf -- tunnel --> cfd[cloudflared on NAS] --> zor[Zoraxy]
    zor -- internal_public_apps --> app[gatherhaus-app :3100<br/>Next.js standalone]
    zor -- internal_public_apps --> ntfy[ntfy :8080]
    app -- nas-bridge --> pg[(postgres :5432<br/>db gatherhaus)]
    app -- internal_public_apps --> ntfy
    app -- bind mount --> up[(/volume1/docker/gatherhaus/uploads)]
    ntfy -- subscription --> host
    bk[gatherhaus-backup-*<br/>nightly sidecars] -- nas-bridge --> pg
    bk -- read-only --> up
    bk --> bkv[(/volume1/backups/gatherhaus)]
```

- Public hostnames: `gather.moreiralabs.org` for the app and `ntfy.moreiralabs.org` for notifications. Both run through the existing Cloudflare Tunnel and Zoraxy, so no router ports are opened ([ADR-0003](decisions/0003-self-host-on-nas.md)).
- One app container serves the guest invites, the host dashboard, Server Actions, OG images and the health endpoints.
- The app reaches ntfy by container name on `internal_public_apps`, and the phones reach it through the tunnel.

## Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js App Router, `output: 'standalone'` | Server Components for data loading, Server Actions for writes, `next/og` for link previews ([ADR-0002](decisions/0002-nextjs-drizzle-postgres.md)) |
| Language | TypeScript, strict | zod for every boundary: env, action inputs, theme knobs |
| Styling | Tailwind CSS v4 | Host app uses brand tokens. Themes define their own tokens as CSS variables |
| Motion | CSS/WAAPI, Motion, GSAP, React Three Fiber + drei | Allowed in themes and `invite-kit/fx` only. The host app uses CSS and Motion |
| Data | Drizzle ORM + PostgreSQL 16 | Shared NAS `postgres` container, its own database and role |
| Auth | Better Auth, Google provider | Allowlist via `HOST_EMAILS` ([ADR-0006](decisions/0006-google-oauth-allowlist.md)) |
| Notifications | ntfy (self-hosted) | Behind a `Notifier` interface ([ADR-0007](decisions/0007-ntfy-host-notifications.md)) |
| Images | `sharp` | Uploads re-encoded to AVIF/WebP at fixed widths |
| Bot protection | Cloudflare Turnstile | Open-link RSVP form only |
| Tests | Vitest, Playwright, axe-core | Includes the theme contract suite ([theme system](../themes/theme-system.md#testing)) |

## Module layout

```
src/
  app/
    (guest)/
      i/[token]/            page.tsx, opengraph-image.tsx, calendar.ics/route.ts
      o/[openToken]/        page.tsx, opengraph-image.tsx
    (host)/host/            dashboard, events/, contacts/, themes/ (gallery)
    themes/[slug]/preview/  host-only preview with fixtures (?state=…&knobs=…)
    healthz/route.ts        process up
    api/health/route.ts     DB reachable and migrations applied
    media/[id]/route.ts     serves processed uploads, long cache
  invite-kit/               headless hooks and components for themes (see theme-system.md)
    fx/                     shared effects: confetti, particles, split text, …
  themes/
    _template/              scaffold copied by /new-theme
    _fixtures/              sample InviteViews for every required state
    <slug>/                 one folder per theme
    registry.ts             slug → manifest (server-safe)
    experiences.tsx         slug → lazy Experience (one chunk per theme)
    invite-page.tsx         what /i, /o and the preview render: page color, provider, theme
  server/
    db/                     drizzle schema, migrations, client
    auth/                   Better Auth config, allowlist guard
    invites/                buildInviteView(), loaders, RSVP service, guest Server Actions, Turnstile, .ics
    notify/                 Notifier interface, ntfy and console implementations
    env.ts                  zod-validated env; refuses to boot when invalid
  host-ui/                  host app components and brand tokens
```

Import boundaries are enforced by lint rules:
- `themes/**` may import `invite-kit/**`, its own files and approved npm packages. Never `server/**` or `host-ui/**`.
- `invite-kit/**` must not import `server/**`. It only receives data and Server Action references through props and context.

## Data model

```mermaid
erDiagram
    contacts ||--o{ invitations : "invited as"
    events ||--o{ invitations : has
    invitations ||--o| rsvps : "answered by"
    user ||--o{ events : creates

    contacts {
      uuid id PK
      text name "host-facing, e.g. Ana & Rui (neighbors)"
      text public_name "guest-facing, e.g. Ana & Rui"
      int default_party_size
      text phone "optional"
      text email "optional"
      text notes
      text[] tags
      text source "manual | open_link"
      timestamptz created_at
    }
    events {
      uuid id PK
      text title
      text host_line "Hosted by …"
      text description "markdown subset"
      timestamptz starts_at
      timestamptz ends_at
      text timezone "IANA"
      text location_name
      text address_full "personal links only"
      text address_city "always public"
      text map_url
      uuid cover_media_id
      timestamptz rsvp_deadline
      text theme_slug
      jsonb theme_knobs "validated by theme schema"
      bool show_guest_list
      bool open_link_enabled
      text open_link_token "128-bit, unique"
      int open_link_max_party_size
      text share_message_template
      text status "draft | published | cancelled"
      text created_by FK
    }
    invitations {
      uuid id PK
      uuid event_id FK
      uuid contact_id FK
      text token "128-bit base62, unique"
      int max_party_size
      text source "direct | open_link"
      timestamptz last_shared_at "set when the host's share sheet resolves"
      timestamptz first_opened_at
      timestamptz last_opened_at
      timestamptz created_at
    }
    rsvps {
      uuid invitation_id PK
      text status "yes | no | maybe"
      int party_size
      text dietary
      text note
      text responded_via "guest | host"
      timestamptz created_at
      timestamptz updated_at
    }
```

Better Auth adds its own `user`, `session`, `account` and `verification` tables. `media` (id, path, mime, widths, created_at) tracks processed uploads.

Notes:
- `(event_id, contact_id)` on `invitations` is unique.
- An event is "over" when `ends_at` (or `starts_at` + 6 h) has passed. That's computed, not stored.
- Deleting a contact is a soft delete while it has invitations to events that aren't over.

## Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/i/[token]` | Token holder | Personal invite. Full address. RSVP and edit |
| `/i/[token]/calendar.ics` | Token holder | Calendar file |
| `/i/[token]/opengraph-image` | Public (crawlers) | Themed 1200×630 preview with title, date, host line and guest name. **No address** |
| `/o/[openToken]` | Anyone with the link | Open invite. City only. RSVP by name with Turnstile |
| `/o/[openToken]/opengraph-image` | Public | Themed preview without a guest name |
| `/host`, `/host/**` | Host session | Dashboard, events, contacts, theme gallery |
| `/themes/[slug]/preview?state=…&knobs=…` | Host session (open in dev) | Theme preview against fixtures. Used by `/new-theme` and the gallery |
| `/media/[id]` | Public, unguessable id | Processed uploads (cover photos) |
| `/dev`, `/dev/sign-in` | Local dev only (`DEV_LOGIN`). Plain 404 otherwise, from the proxy | Mock-data index and login bypass ([ADR-0010](decisions/0010-docker-only-development.md)) |
| `/healthz` | Public | Process up (Zoraxy) |
| `/api/health` | Public | DB and migrations check (Docker `HEALTHCHECK`, home-lab dashboard) |

Unknown, draft, or disabled tokens all render the same neutral "This invite isn't available" page. Nothing reveals which case it was. With Cache Components the static shell (and its `200`) is sent before the token lookup runs, so this is a `200` with `noindex` rather than a `404`; a real `404` would need a database lookup in `proxy.ts`, which isn't worth it for invite links.

## Key flows

### Personal invite and RSVP

```mermaid
sequenceDiagram
    participant G as Guest browser
    participant A as gatherhaus-app
    participant DB as Postgres
    participant N as ntfy
    G->>A: GET /i/{token}
    A->>DB: load invitation + event + rsvp
    A->>A: buildInviteView(addressVisible = true)
    A-->>G: SSR shell + InviteView, lazy theme chunk
    G->>A: open beacon (after hydration, not crawlers)
    G->>A: submitRsvp(token, {status, partySize, dietary, note})
    A->>A: zod validate, deadline check, party size ≤ cap, rate limit
    A->>DB: upsert rsvps
    A->>N: POST topic "Silvas: Yes (3), Holiday Party" + click URL
    A-->>G: updated RsvpState, theme plays confirmation
```

### Open-link RSVP

1. `GET /o/{openToken}`: `buildInviteView` with `addressVisible = false`, so `address_full` is never serialized.
2. The guest submits a name, status, party size (≤ `open_link_max_party_size`) and the Turnstile token.
3. The server verifies Turnstile and the rate limit, then in one transaction creates a `contact` (source `open_link`), an `invitation` (source `open_link`, new token) and the `rsvp`.
4. It responds with a redirect to `/i/{newToken}`. The theme shows a "Save this link to change your RSVP" moment, and the full address is now visible.
5. The ntfy message is tagged "via open link".

### Host notification

`RsvpService` calls `notifier.rsvpChanged({event, contact, before, after})` after the commit. Failures are logged and swallowed, because a notification must never fail an RSVP. Message format:

- Title: `🎉 Holiday Party`
- Body: `The Silvas: Yes, 3 people · "Bringing dessert!"` (or `changed Maybe → No`)
- Click: `${PUBLIC_ORIGIN}/host/events/{id}`
- Priority: high for the first reply, default for changes

### Link previews and opens

Chat apps fetch the page and its OG image when a link is pasted. To keep "opened" honest:
- `first_opened_at` and `last_opened_at` are set by a client beacon after hydration, never during the server GET.
- The beacon ignores known preview user agents (`WhatsApp`, `facebookexternalhit`, `Twitterbot`, `Slackbot`, `TelegramBot`, `Discordbot`, …) as a second line of defense.

## Security and privacy

| Concern | Control |
| --- | --- |
| Address leakage | `buildInviteView()` is the only path to theme data and drops `address_full` unless the address is visible. OG images never include it. Contract tests assert that open-link HTML contains no full-address string |
| Guessable links | 128-bit random tokens (base62). Unknown, draft and disabled tokens all give an identical 404 |
| Indexing | `X-Robots-Tag: noindex, nofollow` on `/i`, `/o`, `/host`. `robots.txt` disallows them |
| Abuse of open link | Turnstile, an in-app token-bucket rate limit per IP and per event, a Cloudflare WAF rate rule, a party size cap. The host can turn the link off or rotate its token |
| Forwarded personal links | Accepted risk: a personal link is a household's key. The host can **regenerate** an invitation's token |
| Host access | Google OAuth with `HOST_EMAILS` allowlist. Sessions are httpOnly, Secure, SameSite=Lax. Server Actions check the session and Next's origin check |
| Real client IP | Read from `CF-Connecting-IP`, but only when the request came through trusted proxies (`TRUST_PROXY`, like hybridx) |
| Input | zod on every action. Markdown subset rendered with sanitization. Free-text length limits (dietary 200, note 500) |
| Uploads | Image MIME sniffing, size limit (10 MB), re-encoded by `sharp` (strips EXIF/GPS), served from `/media/[id]` |
| Third parties | No analytics on invite pages in the MVP. Fonts are self-hosted through `next/font`. Turnstile only on `/o/` |
| Container | `read_only`, `cap_drop: ALL`, `no-new-privileges`, non-root, `mem_limit` ([deployment](../operations/deployment.md)) |

## Configuration

All config comes from env and is validated by `src/server/env.ts` at boot. The full table is in the [deployment doc](../operations/deployment.md#configuration).
