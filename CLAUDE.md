# CLAUDE.md: gatherhaus

Themed, animated event invitations and RSVPs for events at our house. Two hosts (the owner and his wife), guests with no accounts, self-hosted on the home-lab NAS. Start with [README.md](README.md) for the doc map.

@AGENTS.md

## Stack

- **Next.js 16** (App Router, `output: 'standalone'`, **Cache Components + Partial Prefetching on**), React 19, TypeScript (strict), Tailwind CSS v4
- **This is not the Next.js in your training data.** Read the bundled guide in `node_modules/next/dist/docs/` before using an API (see `AGENTS.md`)
- Drizzle ORM + PostgreSQL 16 (the NAS's shared `postgres` container, with its own database and role)
- Better Auth with Google OAuth. Only emails in `HOST_EMAILS` may sign in
- Motion, GSAP and React Three Fiber are available **inside themes only**, imported per theme so they code-split
- Vitest (unit), Playwright (e2e, theme contract tests, screenshots)
- pnpm, Node 24

## Commands

**Everything runs in Docker through `make`** ([ADR-0010](docs/architecture/decisions/0010-docker-only-development.md)). Never run `pnpm`, `node` or `next` on the host. Use the make target, or `docker compose exec app pnpm …` / `docker compose run --rm --no-deps app pnpm …`.

| Command | Does |
| --- | --- |
| `make up` / `make down` / `make logs` | Dev stack: app `:3000` (hot reload), Postgres `127.0.0.1:5434`, ntfy `127.0.0.1:8090`. Seeds mock data on first run |
| `make reset` / `make seed` | Wipe and reseed mock data / seed if empty |
| `make check` | format-check, lint, typecheck, unit tests (the same as CI) |
| `make build` | Production build. **Must pass without a `.env`**, because the image build has none |
| `make db-generate name=<change>` | New migration from `src/server/db/schema.ts`. Review the SQL. Migrations are forward-only |
| `make screenshots` | Phone-size screenshots from the Playwright container → `test-results/screenshots/`. Read them to check UI work |
| `make theme-shots theme=<slug> [states=a,b] [motion=1]` | A theme's preview states → `test-results/themes/<slug>/`, with a `states-sheet.png` (and an `intro-sheet.png` of intro frames with `motion=1`) |
| `make image-check` | Production image boot check (read-only, non-root, refuses to boot without settings, `/dev` 404) |

Local dev is signed in automatically. `/host` → `/dev/sign-in` (login bypass, `DEV_LOGIN`) → back. `/dev` lists theme previews (`/themes/<slug>/preview`, with a bar to switch state and knobs) and the seeded invites by theme state. RSVPs on seeded invites are saved; `make reset` undoes them. The bypass is refused on any non-localhost origin. From containers, the app is `http://gatherhaus-dev:3000`, never `http://app:3000`, because `.app` is HSTS-preloaded and Chromium forces https.

## Where things live

- `src/app/(guest)`: invite routes (`/i/[token]`, `/i/[token]/calendar.ics`, `/o/[openToken]`). `src/app/themes/[slug]/preview`: theme previews against fixtures
- `src/app/(host)/host`: host dashboard (`/host/**`). `src/app/sign-in`: sign-in
- `src/app/dev`: local-only tools (`/dev`, `/dev/sign-in` login bypass). The proxy returns 404 for them unless `DEV_LOGIN`
- `src/server/dev/`: mock data (`seed-data.ts`, deterministic) and seeding. **When the schema or a feature changes, extend the seed** so every state stays testable
- `src/invite-kit/`: the headless primitives and shared `fx/` effects that themes build on
- `src/themes/<slug>/`: one folder per theme. `_template/` is the scaffold, `_fixtures/` the sample views, `registry.ts` the manifests (server-safe), `experiences.tsx` the lazy theme chunks, `invite-page.tsx` what every invite route renders
- `src/server/`: server-only code: `env.ts` (zod-validated settings), `boot.ts`, `db/`, `auth/`, later `invites/` and `notify/`
- `src/host-ui/`: host app components (lit windows, RSVP bar, rows, date formatting in the event's timezone)
- `src/server/events/`: host-only event queries (`requireHost()` inside each)
- `src/server/invites/`: `buildInviteView()` (the only source of theme data), loaders, RSVP save and open-link join, guest Server Actions (rate-limited), Turnstile, calendar files
- `drizzle/`: generated migrations, which ship in the image
- `deploy/homelab/`: NAS compose file, build-and-push and create-db-user scripts, `.env.example`, `ntfy/`
- `docs/`: product, architecture (ADRs), themes, design, operations

## Rules

### Next.js 16 patterns
- **Request-time reads go behind `<Suspense>` inside the page, not the layout.** That covers `headers()`, `cookies()`, `searchParams`, session and DB reads. With Cache Components, a read outside a boundary is a build error or a blocking navigation. A layout boundary doesn't cover client navigations. Follow `src/app/(host)/host/` (layout = static frame + `AccountMenu` auth gate; page = static parts + `<Suspense>` around data).
- **Never read settings during prerender.** `env()` is lazy. Read a request API (`headers()`, `connection()`) before anything that calls `env()`, `db()` or `auth()`. Check this with `pnpm build` without a `.env`.
- Auth: `proxy.ts` is only an optimistic cookie check. `requireHost()` is the real check, and it goes next to every data access and Server Action.
- Load the `next-cache-components-optimizer` skill when a route blocks or shows validation errors.

### Themes
- **New themes are made with the `/new-theme` skill**, which follows [docs/themes/new-theme-skill.md](docs/themes/new-theme-skill.md). Don't hand-roll a theme outside that workflow. (The four starter drafts were built by hand to that blueprint before the skill existed, code-only.)
- Each theme must satisfy the contract in [docs/themes/theme-system.md](docs/themes/theme-system.md). Until the contract suite lands, check every state with `make theme-shots` and keep `registry.test.ts` green.
- Celebrations run from `useRsvpSaved()`, not from effects watching state. Intros come from `useIntro(knobs.intro)`. Theme fonts use `preload: false` (every theme's fonts are reachable from the invite route).
- Manifests import from `@/invite-kit/theme`, never the `@/invite-kit` barrel: server code reads manifests, and the barrel pulls in client hooks.
- Themes only see the `InviteView` DTO through `useInvite()`. They never query the DB or call server code directly. RSVP writes go through `useRsvp()`.
- Before writing a new effect, check `src/invite-kit/fx/`. Effects that two themes need move there.
- A theme used by an upcoming published event may only change in backward-compatible ways. Otherwise fork it as `<slug>-v2`.
- Generated assets (OpenArt, Runway, Suno) must be recorded in `assets/provenance.json` and the theme `README.md`.

### UI work: load the skills first
- **Host app UI:** follow [docs/design/brand.md](docs/design/brand.md) (house at dusk, lit windows, Jost, dark only). Skills: `frontend-design`, `emil-design-eng`, `microinteractions`, `vercel-react-view-transitions`, `tailwind-design-system`, `accessibility`. Review with `web-design-guidelines`.
- **Theme or motion work:** `motion-design` and `animate` (decide), `choreograph` (sequence), `motion` / `gsap-*` / `threejs-*` (implement), `animation-performance` and `review-animations` (verify).
- **Brand:** `brand-ideation` → `brand-identity`.
- Several skills suggest installing outside tools (`agent-browser` globally, LottieFiles Creator MCP, Next codemods). **Ask before installing anything globally or adding an MCP.** Browser checks use Playwright or Claude in Chrome.

### Privacy and security invariants
- **The full address is only sent to the client when `InviteView.addressVisible` is true:** personal links, or open-link guests after they RSVP. Open-link pages and every OG image show the city only.
- Invite and open-link tokens are 128-bit random and base62-encoded. They are never sequential, never logged in full, and never appear in analytics.
- Every response sends `X-Robots-Tag: noindex, nofollow`. `robots.txt` blocks all crawlers except link-preview bots on `/i/` and `/o/`, so pasted invites still unfurl. Invite routes send `Referrer-Policy: no-referrer`.
- "Who's coming" shows only the `public_name` of households that RSVP'd yes, and only when the event enables it.
- Link-preview crawlers (WhatsApp, iMessage, Slack, etc.) must not mark an invite as opened. Opens are recorded by a client beacon after hydration.
- Open-link RSVPs require Cloudflare Turnstile and are rate-limited.
- `/host/**` and `/themes/*/preview` require a host session.

### NAS / deploy constraints
- The NAS is **arm64**. Images are multi-arch and built on the Mac (`deploy/homelab/build-and-push.sh`). The NAS never builds.
- `.env` is baked into the image. Images only go to the private LAN registry, never a public one.
- **Never commit LAN IPs, hostnames of internal services, or secrets.** Use `${REGISTRY}` and `.env`.
- The container runs `read_only` with tmpfs for `/tmp` and `/app/.next/cache`. The only writable bind mount is `/data/uploads`.
- `boot()` exits the process on invalid settings or a failed migration. Never swallow those errors.
- Redirects never use `request.url`, which is `0.0.0.0` behind Zoraxy and in the dev container. Use a relative `Location` (`src/server/http.ts`), or in `proxy.ts` `PUBLIC_ORIGIN` (prod) or the Host header (dev).

## Docs and decisions
- A significant technical decision gets an ADR in `docs/architecture/decisions/`, using the [template](docs/architecture/decisions/template.md), and an entry in the index.
- Keep docs in sync with behavior. If code changes a documented contract, update the doc in the same change.
