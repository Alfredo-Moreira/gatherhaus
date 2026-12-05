# 0002. Next.js, Drizzle and PostgreSQL

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner

## Context and problem statement

gatherhaus needs server-rendered guest pages with rich link previews, a host dashboard, a small relational data model, and a place where very animation-heavy, per-theme code can live without bloating every page. Which application stack?

## Decision drivers

- **Link previews matter:** invites are pasted into WhatsApp and iMessage, so each invite needs server-rendered meta tags and a themed OG image.
- Per-theme code splitting, so a WebGL theme doesn't slow down a CSS-only one.
- Access to the best animation ecosystem: Motion, GSAP, React Three Fiber.
- One container on an 8 GB arm64 NAS shared with other apps.
- Owner familiarity: Portfolio (Next + Motion), nos_kaza (R3F + GSAP), hybridx/nos_raiz (Drizzle + Postgres).

## Considered options

1. Next.js (App Router) + Drizzle + Postgres
2. Fastify + Vite React SPA + Drizzle (the hybridx/nos_raiz pattern)
3. SvelteKit + Drizzle

## Decision outcome

Chosen option: **Next.js + Drizzle + Postgres**. It gives SSR meta, `next/og` images, Server Actions and route-level code splitting in one standalone container, with React's animation ecosystem.

### Consequences

- **Good:**
  - One deployable.
  - Themes are lazy chunks.
  - OG images come almost for free.
  - Server Actions remove most of the API boilerplate.
- **Good:** Drizzle and Postgres match the other NAS apps and reuse the shared `postgres` container and `create-db-user.sh`.
- **Bad:** it differs from the Fastify pattern in hybridx and nos_raiz, so their deploy patterns can't be copied verbatim.
- **Bad:** Next standalone needs a writable `.next/cache`, which is a tmpfs in the read-only container.

## Pros and cons of the options

### Fastify + Vite React

- Good, because it's consistent with the other NAS apps.
- Bad, because per-invite meta and OG rendering have to be hand-rolled, and it's two moving parts.

### SvelteKit

- Good, because the runtime is lighter and transitions are built in.
- Bad, because there's no R3F or Motion, and the owner has less history with it.

## More information

Versions get pinned at scaffold (M0) to the current stable releases. Revisit if Next's standalone output stops fitting in about 256–384 MB of RAM on the NAS.
