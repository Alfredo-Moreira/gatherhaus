# gatherhaus

Themed, animated invitations and RSVPs for events at our house. Self-hosted on the home-lab NAS at `gather.moreiralabs.org`.

A host creates an event, picks a theme from a growing library and sends personal links from her phone. Each guest opens an invite that feels like part of the event: a cinematic, theme-driven experience that ends in a 30-second RSVP. The host can see who's coming, the headcount and dietary needs, and gets a push notification on every reply.

The theme library is the core of the project. New themes are made by describing them to the `/new-theme` Claude skill, which writes the code and motion and generates the art and music.

> **Status:** M0 foundations done: scaffold, auth, database, Docker dev stack with mock data, image and CI. See the [roadmap](docs/roadmap.md).

## Quickstart

Everything runs in Docker ([ADR-0010](docs/architecture/decisions/0010-docker-only-development.md)). The laptop needs **Docker and make**, nothing else.

```sh
make up        # app :3000 (hot reload), Postgres :5434, ntfy :8090; seeds mock data on first run
```

- **http://localhost:3000/host** opens the host dashboard, signed in automatically as a seeded dev host (the login bypass).
- **http://localhost:3000/dev** has the dev tools: sign in as either host, and every seeded invite link labelled with the theme state it shows (fresh, confirmed, deadline passed, cancelled, over, open link).

| Command | Does |
| --- | --- |
| `make logs` · `make down` · `make shell` | Follow the app, stop the stack, shell into the container |
| `make reset` | Wipe the dev database and reseed the mock data (links stay the same) |
| `make check` | Format check, lint, typecheck, unit tests (the same as CI) |
| `make build` | Production build, without a `.env` |
| `make screenshots` | Phone-size screenshots of key pages from a Playwright container → `test-results/screenshots/` |
| `make db-generate name=<change>` | New migration from the schema |
| `make image-check` | Build the production image and boot it read-only/non-root against the dev database |
| `make help` | Everything else |

Optional overrides go in `.env` (see `.env.example`): real Google sign-in, other host emails, and `DEV_BIND`/`DEV_LAN_HOSTS` to open the dev server to phones on the home network.

Claude skills: third-party skills are restored with `npx skills install` (from `skills-lock.json`).

## Documentation map

| Doc | What's in it |
| --- | --- |
| [Product requirements](docs/product/prd.md) | Vision, personas, MVP user stories, non-goals, future iterations, decision log |
| [Architecture overview](docs/architecture/overview.md) | Topology, stack, module layout, data model, routes, flows, security and privacy |
| [Architecture decisions](docs/architecture/decisions/README.md) | ADRs, the reasons behind each choice |
| [Theme system](docs/themes/theme-system.md) | The theme contract: folder layout, manifest, knobs, invite-kit, required states, budgets, tests |
| [`/new-theme` skill blueprint](docs/themes/new-theme-skill.md) | How a theme is designed, generated, tested and reviewed |
| [Starter themes](docs/themes/starter-themes.md) | Briefs for the first four themes |
| [Host app design](docs/design/host-app.md) | Host dashboard UX, screens and motion principles |
| [Deployment](docs/operations/deployment.md) | NAS deploy, Zoraxy and Cloudflare, ntfy, backups, runbook |
| [Roadmap](docs/roadmap.md) | Milestones and exit criteria |
