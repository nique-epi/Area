# syntax=docker/dockerfile:1
# Build context: the repository root.
ARG BUN_VERSION=1.4.5

FROM oven/bun:${BUN_VERSION}-slim AS base
WORKDIR /repo

# The manifests alone, so the install layers below are reused until a
# dependency changes.
FROM base AS manifests
COPY . .
RUN find . -type f ! -name package.json ! -name bun.lock ! -name bunfig.toml -delete

FROM base AS build
COPY --from=manifests /repo .
RUN bun install --frozen-lockfile --filter @area/api
COPY . .
RUN bun run --cwd apps/api db:generate && bun run --cwd apps/api build

# Applies the pending migrations with the Prisma CLI of the build stage, then exits.
FROM build AS migrate
WORKDIR /repo/apps/api
USER bun
CMD ["bun", "run", "db:deploy"]

FROM base AS deps
COPY --from=manifests /repo .
RUN bun install --frozen-lockfile --production --omit=peer --filter @area/api

# What the server and the worker both run: the production dependencies and the bundle.
FROM oven/bun:${BUN_VERSION}-slim AS runtime
LABEL org.opencontainers.image.source="https://github.com/nique-epi/area"
WORKDIR /app
ENV NODE_ENV=production \
    TZ=UTC
COPY --from=deps --chown=bun:bun /repo/node_modules ./node_modules
COPY --from=build --chown=bun:bun /repo/apps/api/dist ./dist
USER bun

# The queue consumers, without HTTP: docker build --target worker.
FROM runtime AS worker
LABEL org.opencontainers.image.title="area-worker" \
      org.opencontainers.image.description="AREA worker"
CMD ["bun", "dist/worker.js"]

# Last stage, so a build without --target still produces the server.
FROM runtime AS runner
LABEL org.opencontainers.image.title="area-api" \
      org.opencontainers.image.description="AREA application server"
ENV PORT=8080
EXPOSE 8080
CMD ["bun", "dist/main.js"]
