# Deployment

**Status:** Proposed (2026-12-04). Decision: [ADR-0003](../architecture/decisions/0003-self-host-on-nas.md). This follows the hybridx home-lab pattern.

## Topology

```mermaid
flowchart LR
    phone([Guest / host phone]) -- HTTPS --> cf[Cloudflare edge] -- tunnel --> cfd[cloudflared on NAS] --> zor[Zoraxy]
    zor -- internal_public_apps --> app[gatherhaus-app :3100]
    zor -- internal_public_apps --> ntfy[ntfy :8080]
    app -- internal_public_apps --> ntfy
    app -- nas-bridge --> pg[(postgres :5432<br/>db gatherhaus)]
    app -- bind mount --> up[(/volume1/docker/gatherhaus/uploads)]
    bk[gatherhaus-backup] -- nas-bridge --> pg
    bk --> bkv[(/volume1/backups/gatherhaus)]
    mac([Mac: build-and-push.sh]) -- push --> reg[(private registry)]
    reg -. pull .-> app
```

## Repository layout

```
deploy/homelab/
  docker-compose.homelab.yml   app + backup sidecar ("TO BE USED IN THE HOMELAB (NAS) ENVIRONMENT ONLY")
  build-and-push.sh            buildx linux/amd64 + linux/arm64, push :X.Y.Z and :latest, rewrite image tag
  create-db-user.sh            copy of hybridx's script: creates role + database from DATABASE_URL
  .env.example                 every variable below with placeholders
  .env                         gitignored. Baked into the image as /app/.env
  ntfy/
    docker-compose.ntfy.yml    shared ntfy service (its own UGOS project)
    server.yml                 ntfy config
VERSION                        semver used by build-and-push.sh
Dockerfile                     multi-stage: pnpm build → node:24-alpine standalone runtime, non-root (1000:1000)
scripts/docker-check.sh        boots the image read-only/non-root: must refuse without settings, be healthy with them
```

Committed files never contain LAN IPs or secrets. The registry address comes from `REGISTRY` in `.env`.

## Configuration

`src/server/env.ts` validates these at boot. `boot()` exits the process when one is invalid or a migration fails, so a misconfigured container stops instead of serving errors. On a public origin, the Google, ntfy and Turnstile settings are required.

| Variable | Used by | Example / rule |
| --- | --- | --- |
| `REGISTRY` | build only | Private LAN registry host:port (stripped from the image) |
| `DATABASE_URL` | app | `postgresql://gatherhaus:<hex24>@postgres:5432/gatherhaus` |
| `PUBLIC_ORIGIN` | app | `https://gather.moreiralabs.org` |
| `PORT` | app | `3100` |
| `TRUST_PROXY` | app | `172.16.0.0/12,192.168.0.0/16,10.0.0.0/8` (same as hybridx) |
| `HOST_EMAILS` | app | Comma-separated Google emails allowed to sign in |
| `BETTER_AUTH_SECRET` | app | `openssl rand -hex 32` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | app | Google Cloud OAuth client. Redirect URI `${PUBLIC_ORIGIN}/api/auth/callback/google` |
| `DEV_LOGIN` | app | `false`. Local development only (email sign-in without Google). Boot is refused when it's on and `PUBLIC_ORIGIN` isn't localhost |
| `NTFY_URL` | app | `http://ntfy:8080` |
| `NTFY_TOPIC` | app | `gatherhaus-rsvps` |
| `NTFY_TOKEN` | app | Write-only ntfy access token |
| `TURNSTILE_SITE_KEY` | app | Cloudflare Turnstile site key (public; read at run time and passed to the page, so no rebuild is needed) |
| `TURNSTILE_SECRET_KEY` | app | Turnstile secret |
| `UPLOADS_DIR` | app | `/data/uploads` (set by the image) |
| `MIGRATIONS_DIR` | app | `/app/drizzle` (set by the image) |
| `RSVP_RATE_LIMIT` | app | RSVP submissions per IP per 10 min, default `20` |
| `LOG_LEVEL` | app | `info` |

## Container hardening

This matches hybridx:
- `platform: linux/arm64`, `container_name: gatherhaus-app`, `restart: unless-stopped`
- No published ports. Zoraxy reaches `http://gatherhaus-app:3100` on `internal_public_apps`
- `read_only: true`, tmpfs: `/tmp:size=32m`, `/app/.next/cache:size=128m`
- `cap_drop: [ALL]`, `security_opt: [no-new-privileges:true]`, `mem_limit: 384m`, `pids_limit: 128`, runs as `1000:1000`
- Only writable bind mount: `/volume1/docker/gatherhaus/uploads:/data/uploads`
- Docker `HEALTHCHECK` on `/api/health`
- Networks: `internal_public_apps`, `nas-bridge` (both `external: true`)

## First deploy

1. **Google OAuth:** create an OAuth client (web) with redirect URI `https://gather.moreiralabs.org/api/auth/callback/google` and put the credentials in `deploy/homelab/.env`.
1. **Turnstile:** create a widget for `gather.moreiralabs.org` and put the keys in `.env`.
1. **ntfy:** see [ntfy](#ntfy) (one time, shared).
1. **Database:** `NAS_SSH=<user>@<nas-host> deploy/homelab/create-db-user.sh` creates the `gatherhaus` role and database from `DATABASE_URL`.
1. **Folders:** on the NAS, run:
   ```sh
   sudo mkdir -p /volume1/docker/gatherhaus/uploads /volume1/backups/gatherhaus/{db,uploads}
   sudo chown -R 1000:1000 /volume1/docker/gatherhaus /volume1/backups/gatherhaus
   sudo chmod 700 /volume1/docker/gatherhaus/uploads
   ```
1. **Build and push:** `deploy/homelab/build-and-push.sh`. Before the first push, `docker build -t gatherhaus:local . && scripts/docker-check.sh` checks the image locally.
1. **Run:** paste `deploy/homelab/docker-compose.homelab.yml` into the UGOS Docker UI (project `gatherhaus`) and start it. Migrations run at startup, are idempotent, and only go forward.
1. **Zoraxy:** add a proxy rule `gather.moreiralabs.org` → `http://gatherhaus-app:3100`, with an uptime check on `/healthz`.
1. **Cloudflare:**
   - Tunnel public hostname `gather.moreiralabs.org` → Zoraxy.
   - **Don't** put Cloudflare Access on this hostname. Guests must reach `/i/`, `/o/`, `/media/` and the OG routes. Optional: an Access app scoped to the `/host` path only.
   - Add a WAF rate-limiting rule for `POST` to `/o/*` and `/i/*`.
1. **Home-lab dashboard:** add a gatherhaus health check to `home-lab/config/homelab.yaml` (`${GATHERHAUS_URL}/api/health`).
1. **Smoke test:** sign in as both hosts, create a test event, open a personal link on a phone outside the home Wi-Fi, RSVP, and get the ntfy push.

## ntfy

ntfy is shared infrastructure ([ADR-0007](../architecture/decisions/0007-ntfy-host-notifications.md)), so it's deployed as its own UGOS project `ntfy` from `deploy/homelab/ntfy/`.

- **Image:** `binwiederhier/ntfy` (multi-arch, arm64), `command: serve`, `container_name: ntfy`, network `internal_public_apps`, same hardening, bind mount `/volume1/docker/ntfy:/var/lib/ntfy`.
- **`server.yml`:**
  ```yaml
  base-url: "https://ntfy.moreiralabs.org"
  behind-proxy: true
  auth-file: "/var/lib/ntfy/user.db"
  auth-default-access: "deny-all"
  cache-file: "/var/lib/ntfy/cache.db"
  ```
- **Users and access:**
  ```sh
  docker exec -it ntfy ntfy user add <host1>        # and <host2>
  docker exec -it ntfy ntfy access <host1> gatherhaus-rsvps read-only
  docker exec -it ntfy ntfy user add gatherhaus-bot
  docker exec -it ntfy ntfy access gatherhaus-bot gatherhaus-rsvps write-only
  docker exec -it ntfy ntfy token add gatherhaus-bot   # → NTFY_TOKEN
  ```
- **Exposure:** a Zoraxy rule `ntfy.moreiralabs.org` → `http://ntfy:8080` and a Cloudflare tunnel hostname. No Cloudflare Access here, because the phone app authenticates with ntfy credentials.
- **Phones (Android):**
  1. Install ntfy from Play Store or F-Droid.
  2. Settings → add the server `https://ntfy.moreiralabs.org` with the user's credentials.
  3. Subscribe to `gatherhaus-rsvps`.
  4. Turn on "instant delivery" and exclude the app from battery optimization.

## Backups

Nightly, 14-day retention, on the NAS. Offsite is a follow-up ([ADR-0003](../architecture/decisions/0003-self-host-on-nas.md#backups)). Two sidecars in the gatherhaus compose project:

| Service | Image | Does |
| --- | --- | --- |
| `gatherhaus-backup-db` | `prodrigestivill/postgres-backup-local` (multi-arch) | `SCHEDULE=@daily`, `BACKUP_KEEP_DAYS=14`, `POSTGRES_HOST=postgres`, `POSTGRES_DB=gatherhaus`. Writes to `/volume1/backups/gatherhaus/db` |
| `gatherhaus-backup-uploads` | `alpine` + crond | Nightly `tar czf` of the uploads mount (read-only) to `/volume1/backups/gatherhaus/uploads`, deleting archives older than 14 days |

The backup DB password is set as a UGOS project environment variable and never committed. Both sidecars send a ntfy message to a `homelab-alerts` topic when they fail. That's optional at M5.

**Restore drill (do it once before the first real event):**
1. `gunzip -c <dump>.sql.gz | docker exec -i postgres psql -U gatherhaus -d gatherhaus_restore`
2. Point a local dev instance at the restored database and check that events, invitations and RSVPs are intact.
3. Untar the uploads archive into a scratch folder and check that the `/media/<id>` files resolve.

## Upgrades

1. Bump `VERSION`.
2. Run `build-and-push.sh`.
3. Paste the updated compose file into UGOS and recreate the containers.
4. Theme changes ship the same way, because themes are code. Check the [versioning rule](../themes/theme-system.md#registry-and-lifecycle) before changing a theme used by an upcoming event.

## Health

| Endpoint | Meaning | Used by |
| --- | --- | --- |
| `GET /healthz` | Process up | Zoraxy uptime |
| `GET /api/health` | DB reachable, migrations applied | Docker `HEALTHCHECK`, home-lab dashboard |

## Runbook

| Situation | Action |
| --- | --- |
| Open link being abused | Event → Share → turn off the open link or rotate it. Delete unwanted open-link invitations |
| A personal link was forwarded to the wrong person | Guest → "Regenerate link", then resend |
| Add a co-host | Add the email to `HOST_EMAILS`, rebuild and push, recreate |
| No ntfy pushes | Check `docker logs gatherhaus-app` for notifier errors, `docker logs ntfy`, the token's write access, the phone's battery optimization exclusion |
| Theme looks broken on a phone | Reproduce with `/themes/<slug>/preview?state=…`, run `/review-theme <slug>`, fix, then redeploy |
| NAS or internet down | Invites are unreachable until it's back. Tell guests directly if it happens near an RSVP deadline |
