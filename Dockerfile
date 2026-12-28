# syntax=docker/dockerfile:1
# Next.js standalone server. docs/operations/deployment.md

# --- Build ----------------------------------------------------------------------------------
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

# --- Runtime: standalone output + migrations, non-root ---------------------------------------
FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/drizzle ./drizzle

ARG APP_VERSION=dev
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    APP_VERSION=${APP_VERSION} \
    PORT=3100 \
    HOSTNAME=0.0.0.0 \
    MIGRATIONS_DIR=/app/drizzle \
    UPLOADS_DIR=/data/uploads

USER node
EXPOSE 3100
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3100/api/health >/dev/null || exit 1

# Settings come from the environment, or from /app/.env in the homelab image.
CMD ["node", "--env-file-if-exists=/app/.env", "server.js"]

# --- Development (docker-compose.yml, ADR-0010) -----------------------------------------------
# Source is bind-mounted at /app; node_modules (pnpm keeps its store there) and .next live in volumes,
# so the Mac's and the container's platform binaries never mix. Nothing runs on the host.
FROM node:24-alpine AS dev
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    COREPACK_HOME=/opt/corepack \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
# `pnpm --version` once at build time: pnpm 12 fetches its native binary into the corepack cache.
COPY package.json ./
RUN corepack enable \
 && corepack install \
 && pnpm --version >/dev/null \
 && mkdir -p node_modules .next \
 && chown -R node:node /app /opt/corepack
USER node
EXPOSE 3000
CMD ["sh", "-c", "pnpm install --frozen-lockfile && pnpm db:seed --if-empty && exec pnpm dev --hostname 0.0.0.0"]

# --- Homelab settings: deploy/homelab/.env minus the build-only REGISTRY key -----------------
# It reaches this build only through the `homelab-env` build context (build-and-push.sh); the
# main context excludes it (.dockerignore). Never push the homelab image to a public registry.
FROM alpine:3.25 AS homelab-settings
COPY --from=homelab-env .env /in/.env
RUN mkdir /out \
 && grep -E '^[A-Za-z_][A-Za-z0-9_]*=' /in/.env | grep -v '^REGISTRY=' > /out/.env

FROM runtime AS homelab
COPY --from=homelab-settings --chown=node:node --chmod=600 /out/.env /app/.env

# Default target stays the plain runtime image (no credentials).
FROM runtime
