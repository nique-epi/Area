# syntax=docker/dockerfile:1
# Build context: the repository root.
ARG BUN_VERSION=1.4.5
ARG NODE_VERSION=26
ARG NGINX_VERSION=1.30

FROM oven/bun:${BUN_VERSION}-slim AS bun

# Bun installs and runs the scripts, Node runs the Next.js build.
FROM node:${NODE_VERSION}-slim AS base
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bunx /usr/local/bin/
WORKDIR /repo

# The manifests alone, so the install layers below are reused until a
# dependency changes.
FROM base AS manifests
COPY . .
RUN find . -type f ! -name package.json ! -name bun.lock ! -name bunfig.toml -delete

FROM base AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=manifests /repo .
RUN bun install --frozen-lockfile --filter @area/web
COPY . .
# Address of the API as the browser reaches it; compose publishes the server on 8080.
ARG NEXT_PUBLIC_API_URL=http://localhost:8080
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
RUN bun run --cwd apps/web build

# The export is static: nginx serves it, no Node process runs in production.
FROM nginxinc/nginx-unprivileged:${NGINX_VERSION}-alpine AS runner
LABEL org.opencontainers.image.title="area-web" \
      org.opencontainers.image.description="AREA web client" \
      org.opencontainers.image.source="https://github.com/nique-epi/area"
COPY apps/web/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/out /usr/share/nginx/html
EXPOSE 8081
