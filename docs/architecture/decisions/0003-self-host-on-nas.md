# 0003. Self-host on the home NAS at gather.moreiralabs.org

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner

## Context and problem statement

Guests must reach invites from the internet, but the app is for one household's parties. Where does it run, and under what name?

## Decision drivers

- Existing, working platform: UGREEN NAS (arm64, UGOS Pro), Cloudflare Tunnel → Zoraxy, shared Postgres 16, private LAN registry, documented in home-lab and hybridx.
- No router ports to open, and TLS terminates at Cloudflare.
- Near-zero running cost.
- Guests see the domain, so it should be friendly. A custom domain may come later.

## Considered options

1. NAS via the existing tunnel on a `moreiralabs.org` subdomain
2. Vercel or another managed host
3. NAS now, with a dedicated custom domain bought up front

## Decision outcome

Chosen option: **the NAS via the existing tunnel at `gather.moreiralabs.org`**, with `PUBLIC_ORIGIN` configurable so moving to a custom domain later is only a config change.

The deploy follows the hybridx pattern:
- a multi-arch image built on the Mac and pushed to the private registry
- `deploy/homelab/docker-compose.homelab.yml` pasted into the UGOS Docker UI
- a Zoraxy rule to `gatherhaus-app:3100`
- a Cloudflare tunnel public hostname

### Consequences

- **Good:** free, reuses Postgres and the operational habits the owner already has.
- **Bad:** uptime depends on home power and internet. If the NAS is down, invites are down. This is acceptable for a household app.
- **Bad:** `.env` is baked into the image, so changing a setting means rebuilding and pushing.

### Backups

- A nightly `pg_dump` of the `gatherhaus` database and a nightly archive of `/volume1/docker/gatherhaus/uploads` go to `/volume1/backups/gatherhaus`, kept for 14 days. A sidecar in the same compose project does this ([deployment](../../operations/deployment.md#backups)).
- An offsite copy is a tracked follow-up shared with the other home-lab apps.

## More information

Revisit (in the spirit of nos_raiz ADR-0010) if gatherhaus is opened to other hosts, or if a missed invite because of an outage starts to matter.
