# 0010. Docker-only development with seeded mock data and a local login bypass

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner

## Context and problem statement

The owner wants nothing (Node, pnpm, Postgres) running on the laptop itself. Day-to-day work, and especially building themes with `/new-theme`, needs a running app with realistic data in every state a theme must render, plus quick access to the host dashboard without Google sign-in. How should local development work?

## Decision drivers

- The host needs Docker and make, nothing else. This matches nos_raiz ADR-0006.
- Realistic data across every invite state (fresh, confirmed yes/no/maybe, deadline passed, cancelled, over, open link) for themes and the dashboard.
- Signing in shouldn't need Google or typing anything locally, and the bypass must be impossible to switch on in production.
- A browser that also runs in Docker, for screenshots and (from M2) theme contract tests.

## Considered options

1. **Docker-only development:** compose stack plus a Makefile, seeded data, a dev-only login bypass
2. Node on the host with only Postgres in Docker (the M0 starting point)
3. A VS Code Dev Container

## Decision outcome

Chosen option: **Docker-only development.**

- **Stack** (`docker-compose.yml`, `make up`):
  - `app`: the `dev` stage of the Dockerfile running `next dev`. Source is bind-mounted with hot reload, and `node_modules` and `.next` live in named volumes.
  - `db`: Postgres 16, with a `gatherhaus_test` database alongside.
  - `ntfy`
  - `playwright` (profile `tools`): the official image, matched to `@playwright/test`.
- **Commands:** every task is a `make` target wrapping `docker compose`: `up`, `down`, `logs`, `seed`, `reset`, `test`, `lint`, `typecheck`, `format`, `check`, `build`, `db-generate`, `screenshots`, `image`, `image-check`. CI runs the same pnpm scripts that the targets wrap.
- **Mock data** (`src/server/dev/seed-data.ts`):
  - built around the theme contract: one event per starter theme, every invite state, open-link guests, pending guests that are unsent, sent, or opened, dietary notes and host-recorded replies
  - ids and tokens derived from labels, so links survive `make reset`
  - seeded on first start, and listed at `/dev`
- **Login bypass:**
  - `/dev/sign-in?as=<host>&next=<path>` uses a separate dev-only Better Auth instance with the official `testUtils` plugin to mint a real session for an allowlisted host.
  - The proxy sends cookieless `/host/**` requests there, so `/host` just opens.
  - The production auth instance doesn't load the plugin.
- **Guards** (all four must hold):
  1. `DEV_LOGIN=true`, which `env.ts` refuses on any non-localhost `PUBLIC_ORIGIN`
  2. the proxy returns a plain 404 for `/dev/**` when `DEV_LOGIN` is off
  3. the route re-checks the settings
  4. seeding refuses any database host other than `db` or localhost

  `scripts/docker-check.sh` asserts the production image returns 404 for `/dev` and `/dev/sign-in`.

### Consequences

- **Good:** `git clone` → `make up` → `http://localhost:3000/host`, already signed in, with data.
- **Good:** themes can be previewed against real invites in every state, from a laptop or (with `DEV_BIND=0.0.0.0`) the host's phone on the home network.
- **Bad:** editor tooling (type hints, ESLint in the IDE) wants `node_modules` on the host. A Dev Container can add that later.
- **Bad:** two gotchas are now handled in code:
  - The server binds `0.0.0.0`, so redirects are built from `PUBLIC_ORIGIN` in production and from the browser's Host header in dev.
  - Browsers can't reach the service as `app` (`.app` is an HSTS-preloaded TLD), so the app has the network alias `gatherhaus-dev`.

## More information

The workflow is in the [README](../../../README.md#quickstart) and [CLAUDE.md](../../../CLAUDE.md). This builds on [ADR-0006](0006-google-oauth-allowlist.md): the allowlist hooks apply to the bypass too.
