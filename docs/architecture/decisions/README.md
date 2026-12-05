# Architecture decision records

Each significant technical decision is recorded as an ADR in [MADR](https://adr.github.io/madr/) format. New ADRs start from the [template](template.md) and get a row here.

| ADR | Title | Status | Date |
| --- | --- | --- | --- |
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted | 2026-12-04 |
| [0002](0002-nextjs-drizzle-postgres.md) | Next.js, Drizzle and PostgreSQL | Accepted | 2026-12-04 |
| [0003](0003-self-host-on-nas.md) | Self-host on the home NAS at gather.moreiralabs.org | Accepted | 2026-12-04 |
| [0004](0004-code-themes-own-the-experience.md) | Themes are code and own the whole guest experience | Accepted | 2026-12-04 |
| [0005](0005-personal-links-and-open-link.md) | Personal links per household plus an auto-accepted open link | Accepted | 2026-12-04 |
| [0006](0006-google-oauth-allowlist.md) | Google sign-in with an email allowlist for hosts | Accepted | 2026-12-04 |
| [0007](0007-ntfy-host-notifications.md) | Self-hosted ntfy for host notifications | Accepted | 2026-12-04 |
| [0008](0008-ai-generated-theme-assets.md) | AI-generated theme art and music, committed with provenance | Accepted | 2026-12-04 |
| [0009](0009-share-sheet-delivery.md) | Invites are delivered through the host's share sheet | Accepted | 2026-12-04 |
| [0010](0010-docker-only-development.md) | Docker-only development with seeded mock data and a local login bypass | Accepted | 2026-12-04 |

## Planned

| Topic | When |
| --- | --- |
| Offsite backups (shared with other home-lab apps) | Before more than a handful of events depend on it |
| Custom RSVP questions data model | First post-MVP iteration |
| Email delivery provider | If and when email invites are added |
