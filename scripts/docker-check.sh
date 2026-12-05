#!/usr/bin/env bash
# Boot the image the way the NAS runs it (read-only, non-root, no capabilities) and check that:
#   1. without settings it refuses to start, and
#   2. with settings it migrates, serves /healthz and /api/health, gates /host, and turns healthy.
#
#   scripts/docker-check.sh [image]          (default gatherhaus:local)
#
# Needs a Postgres reachable from the container: DATABASE_URL (default: the dev database from
# docker-compose.dev.yml via host.docker.internal; CI passes its service container).
set -euo pipefail

IMAGE="${1:-gatherhaus:local}"
NAME="gatherhaus-check-$$"
PORT="${CHECK_PORT:-3199}"
DATABASE_URL="${DATABASE_URL:-postgresql://gatherhaus:gatherhaus-dev@host.docker.internal:5434/gatherhaus}"
# shellcheck disable=SC2054 # the comma belongs to the tmpfs mount options
HARDEN=(
  --read-only
  --tmpfs /tmp:size=32m
  --tmpfs /app/.next/cache:size=128m,mode=1777
  --cap-drop ALL
  --security-opt no-new-privileges:true
  --memory 384m
  --pids-limit 128
  --add-host host.docker.internal:host-gateway
)

fail() {
  echo "FAIL: $*" >&2
  docker logs "${NAME}" 2>&1 | tail -20 >&2 || true
  exit 1
}
cleanup() { docker rm -f "${NAME}" >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "==> 1. No settings: must refuse to boot"
docker run -d --name "${NAME}" "${HARDEN[@]}" "${IMAGE}" >/dev/null
for _ in $(seq 1 20); do
  [ "$(docker inspect -f '{{.State.Running}}' "${NAME}")" = false ] && break
  sleep 1
done
[ "$(docker inspect -f '{{.State.Running}}' "${NAME}")" = false ] || fail "server kept running without settings"
docker logs "${NAME}" 2>&1 | grep -q 'Invalid environment' || fail "no 'Invalid environment' message"
echo "    refused to boot, as expected"
cleanup

echo "==> 2. With settings: read-only, non-root, healthy"
docker run -d --name "${NAME}" "${HARDEN[@]}" -p "127.0.0.1:${PORT}:3100" \
  -e DATABASE_URL="${DATABASE_URL}" \
  -e PUBLIC_ORIGIN="http://localhost:${PORT}" \
  -e HOST_EMAILS=host@example.com \
  -e BETTER_AUTH_SECRET="$(openssl rand -hex 32)" \
  -e GOOGLE_CLIENT_ID=check -e GOOGLE_CLIENT_SECRET=check \
  "${IMAGE}" >/dev/null

base="http://127.0.0.1:${PORT}"
for _ in $(seq 1 30); do curl -sf -o /dev/null "${base}/healthz" && break; sleep 1; done

[ "$(docker exec "${NAME}" id -u)" = 1000 ] || fail "not running as uid 1000"
curl -sf "${base}/healthz" | grep -q '"ok"' || fail "/healthz"
curl -sf "${base}/api/health" | grep -q '"migrations":"ok"' || fail "/api/health"
[ "$(curl -s -o /dev/null -w '%{http_code}' "${base}/host")" = 307 ] || fail "/host is not gated"
# Redirects must name the public origin, never the address the server is bound to (0.0.0.0).
location="$(curl -s -o /dev/null -w '%{redirect_url}' "${base}/host")"
[ "${location}" = "http://localhost:${PORT}/sign-in" ] || fail "/host redirects to ${location}"
[ "$(curl -s -o /dev/null -w '%{http_code}' "${base}/dev/sign-in")" = 404 ] || fail "/dev/sign-in must 404"
[ "$(curl -s -o /dev/null -w '%{http_code}' "${base}/dev")" = 404 ] || fail "/dev must 404"
[ "$(curl -s -o /dev/null -w '%{http_code}' "${base}/sign-in")" = 200 ] || fail "/sign-in"
for _ in $(seq 1 40); do
  [ "$(docker inspect -f '{{.State.Health.Status}}' "${NAME}")" = healthy ] && break
  sleep 1
done
[ "$(docker inspect -f '{{.State.Health.Status}}' "${NAME}")" = healthy ] || fail "HEALTHCHECK not healthy"
echo "    healthy: /healthz, /api/health, /host gated (to PUBLIC_ORIGIN), /dev 404, uid 1000, read-only"
echo "==> OK"
