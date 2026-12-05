#!/usr/bin/env bash
# Build the gatherhaus image for linux/amd64 and linux/arm64 with deploy/homelab/.env baked in,
# push it to the private registry, then point docker-compose.homelab.yml at the new tag.
#
#   deploy/homelab/build-and-push.sh [tag]     (tag defaults to VERSION in the repo root)
#
# Then on the NAS: docker compose -f docker-compose.homelab.yml up -d
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "${HERE}/../.." && pwd)"
ENV_FILE="${HERE}/.env"
COMPOSE_FILE="${HERE}/docker-compose.homelab.yml"
IMAGE_NAME="gatherhaus"

# Read one KEY=value from .env without executing the file.
env_value() {
  grep -E "^${1}=" "${ENV_FILE}" 2>/dev/null | tail -n 1 | cut -d= -f2- || true
}

fail() {
  echo "error: $*" >&2
  exit 1
}

echo "==> Checking ${ENV_FILE}"
[ -f "${ENV_FILE}" ] || fail "${ENV_FILE} not found. Copy .env.example to .env and fill it in."

REGISTRY="$(env_value REGISTRY)"
[[ "${REGISTRY}" =~ ^[A-Za-z0-9.-]+:[0-9]+$ ]] \
  || fail "set REGISTRY=host:port in .env (e.g. REGISTRY=<nas-host>:5000)"

case "$(env_value DATABASE_URL)" in
  postgresql://*@*/*) ;;
  *) fail "set DATABASE_URL to postgresql://USER:PASSWORD@postgres:5432/gatherhaus" ;;
esac

AUTH_SECRET="$(env_value BETTER_AUTH_SECRET)"
[ "${#AUTH_SECRET}" -ge 32 ] || fail "BETTER_AUTH_SECRET must be at least 32 characters (openssl rand -hex 32)"

[ -n "$(env_value HOST_EMAILS)" ] || fail "set HOST_EMAILS to the Google emails allowed to sign in"
[ -n "$(env_value GOOGLE_CLIENT_ID)" ] && [ -n "$(env_value GOOGLE_CLIENT_SECRET)" ] \
  || fail "set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET"

case "$(env_value PUBLIC_ORIGIN)" in
  https://*) ;;
  *) fail "set PUBLIC_ORIGIN to the https:// address of the app (e.g. https://gather.moreiralabs.org)" ;;
esac


VERSION="$(tr -d '[:space:]' < "${ROOT}/VERSION")"
TAG="${1:-${VERSION}}"
IMAGE="${REGISTRY}/${IMAGE_NAME}"

echo "==> Setting up a multi-platform builder"
# The registry speaks plain HTTP on the LAN: tell BuildKit, for this registry only.
BUILDKITD_CONFIG="$(mktemp)"
trap 'rm -f "${BUILDKITD_CONFIG}"' EXIT
printf '[registry."%s"]\n  http = true\n  insecure = true\n' "${REGISTRY}" > "${BUILDKITD_CONFIG}"
docker buildx inspect gatherhaus-builder &>/dev/null \
  && docker buildx rm gatherhaus-builder
docker buildx create --name gatherhaus-builder --config "${BUILDKITD_CONFIG}" --use >/dev/null

echo "==> Building ${IMAGE}:${TAG} (linux/amd64, linux/arm64)"
# .env reaches the build only through the `homelab-env` context; the main context excludes it.
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --target homelab \
  --build-context "homelab-env=${HERE}" \
  --build-arg "APP_VERSION=${TAG}" \
  --push \
  -t "${IMAGE}:${TAG}" \
  -t "${IMAGE}:latest" \
  "${ROOT}"

echo "==> Pointing docker-compose.homelab.yml at ${TAG}"
# Matches any registry, so changing REGISTRY in .env also moves the compose file.
sed -i '' -E "s|^( *image: *)[^ ]+/${IMAGE_NAME}:[^ ]+|\\1${IMAGE}:${TAG}|" "${COMPOSE_FILE}"

echo "==> Done. Image available at ${IMAGE}:${TAG}"
echo ""
echo "On the NAS:"
echo "  docker compose -f docker-compose.homelab.yml pull"
echo "  docker compose -f docker-compose.homelab.yml up -d"
