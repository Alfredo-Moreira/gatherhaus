# Roadmap

**Status:** Draft (2026-12-04). There's no hard date. The goal is to get the theme system and the `/new-theme` skill right.

| Phase | Goal | Exit criteria |
| --- | --- | --- |
| **P1 Docs** ✅ | Product, architecture, theme contract, ops | This doc set exists, and the owner has reviewed it |
| **P2 Skills** ✅ | Choose and install the skills the build relies on | 44 skills in `.claude/skills/` ([inventory](#p2-installed-skills)). Custom `new-theme` / `review-theme` come in M3 |
| **M0 Foundations** ✅ (brand pass moved to M1) | Scaffold that deploys, Docker-only dev ([ADR-0010](architecture/decisions/0010-docker-only-development.md)) | Docker dev stack (`make up`), mock data at `/dev`, local login bypass, Playwright container. Next.js + Tailwind v4 + Drizzle + Better Auth (Google, allowlist). `env.ts`. `/healthz` and `/api/health`. Dockerfile (arm64). `deploy/homelab/*`. CI (lint, typecheck, unit, build). Dev compose for Postgres + ntfy. Brand tokens from a brand skill run |
| **M1 Host core** ← in progress | Host can manage events and guests | Done: brand ([brand.md](design/brand.md)), events home, read-only event page with guest list. To do: Contacts CRUD with tags. Event CRUD with draft/publish/cancel/duplicate. Invitations with tokens and caps. Share sheet + `last_shared_at`. Dashboard counts and dietary summary. Record RSVP on a guest's behalf. PWA manifest |
| **M2 Guest core + theme runtime** ← in progress | Any theme can plug in | Done: `buildInviteView()` with address visibility. invite-kit (all hooks except audio) and `fx/` (particles, confetti). Registry, `_template`, `_fixtures`, preview route with a state/knob bar. Personal + open-link RSVP (Turnstile, rate limits). `.ics`. Open beacon. **Code-only drafts of the four starter themes** for review. To do: the contract suite (in the `playwright` compose service, against seeded invites and fixtures, green against `_template`). OG images. Audio hook. Cover photos (`/media/[id]`) |
| **M3 Theme skill + first theme** | The library can grow | `/new-theme` and `/review-theme` skills built from the [blueprint](themes/new-theme-skill.md). The first approved draft (likely **Elegant Soirée**) taken through the skill's `revise` → art and music → `promote`, approved by the host on her phone |
| **M4 Library + notifications** | MVP feature-complete | Holiday Glow, Birthday Bash, Backyard Summer made with the skill and promoted. ntfy notifier live. Theme gallery |
| **M5 Launch** | Real event on the NAS | Deployed to `gather.moreiralabs.org`. Backups running and the restore drill done. Smoke test from an off-network phone. **One small real event** run end to end, with a retro afterwards |

## P2: installed skills

Installed 2026-12-04. Skills tracked in `skills-lock.json` are gitignored and restored with `npx skills install`. The vendored ones are committed with their LICENSE files.

| Purpose | Skills | Source |
| --- | --- | --- |
| Visual design and taste | `frontend-design`, `design-taste-frontend`, `web-design-guidelines`, `accessibility`, `tailwind-design-system` | lock (anthropics, Leonxlnx, vercel-labs, addyosmani, wshobson) |
| Motion craft | `emil-design-eng`, `animation-performance`, `motion-design` (LottieFiles), `microinteractions`, `vercel-react-view-transitions` | lock |
| Motion libraries | `motion`, `animate`, `choreograph`, `review-animations`, `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-react`, `gsap-plugins`, `gsap-performance`, `gsap-utils` | vendored (from nos_kaza) |
| 3D | `threejs-react-three-fiber`, `threejs-materials`, `threejs-lighting`, `threejs-geometry`, `threejs-textures`, `threejs-interaction`, `threejs-performance`, `threejs-postprocessing` (vendored), `threejs-shaders` (lock) | mixed |
| Brand | `brand-ideation`, `brand-identity` | lock |
| Engineering | `postgres-drizzle`, `vercel-react-best-practices`, `better-auth-best-practices`, `security-review`, `tdd`, `playwright-best-practices` | lock |
| Next.js 16 | `next-dev-loop`, `next-cache-components-optimizer`, `next-partial-prefetching-optimizer`, `next-bundle-optimizer` (official, vercel/next.js) | lock |
| Process | `grilling`, `find-skills` | lock |

Looked at and rejected (skills.sh search):
- `uxpilot-ai/frontend-design-skill@ui-design` needs a paid UX Pilot account and their hosted MCP.
- `nextlevelbuilder/ui-ux-pro-max-skill@design-system` is mostly slide generation with bundled scripts, and overlaps with `tailwind-design-system`.
- `wshobson/agents@nextjs-app-router-patterns` predates Next 16. The Next.js docs bundled in `node_modules/next/dist/docs/` are authoritative instead (see `AGENTS.md`).

Audit flags, reviewed:
- `motion-design` is flagged CRITICAL by the skills.sh/Snyk audit. The only trigger is a suggestion to install LottieFiles' hosted Creator MCP when a rendered file is requested. We don't use that MCP.
- The four `next-*` skills are flagged HIGH/CRITICAL for their setup steps (`npm i -g agent-browser`, `next upgrade`, codemods). They come from the official vercel/next.js repo. CLAUDE.md says to ask before any global install.
- The `next-cache-components-adoption` and `next-partial-prefetching-adoption` skills were skipped because they migrate existing apps, and gatherhaus started with both features on.

Custom skills to build in M3: **`new-theme`** and **`review-theme`**.

## After the MVP

The order comes from the [PRD](product/prd.md#future-iterations):
1. custom RSVP questions
2. email invites
3. reminder pushes to the host
4. event announcements
5. guestbook / photo wall
6. potluck slots
7. recurring events

Then more co-hosts, Portuguese, an in-app theme request form, a custom domain and offsite backups.
