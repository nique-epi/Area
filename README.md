# AREA

[![API CI](https://github.com/nique-epi/area/actions/workflows/api-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/api-ci.yml)
[![Web CI](https://github.com/nique-epi/area/actions/workflows/web-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/web-ci.yml)
[![Mobile CI](https://github.com/nique-epi/area/actions/workflows/mobile-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/mobile-ci.yml)
[![Repo CI](https://github.com/nique-epi/area/actions/workflows/repo-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/repo-ci.yml)
[![Docs CI](https://github.com/nique-epi/area/actions/workflows/docs-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/docs-ci.yml)

An automation platform in the spirit of IFTTT or Zapier, built as an Epitech third-year project.

## The project

A user connects **services** (GitHub, Google, Discord…) and builds **AREAs**. An AREA links an **Action** of one service, the trigger, to a **REAction** of another service: "when an issue is opened on this repository, post a message in this channel". The server watches the actions through **hooks** and runs the linked reactions.

The project has three parts, in a TypeScript monorepo (Bun workspace + Turborepo):

```
web client    ─┐
               ├─▶  application server  ─▶  third-party services
mobile client ─┘       (REST API)
```

- The **application server** holds all the business logic and is the only part that calls third-party services.
- The **web client** and the **mobile client** display and forward: they only talk to the API and hold no business rules.
- `GET /about.json`, on the server, describes the client host, the current time and every service with its actions and reactions: it is the contract of what the platform offers.

### Status

The three apps start, are tested, build, and run with Docker Compose. The server has its accounts, the base of workflow runs and two services: GitHub (an issue opened, a pull request merged, an issue created, a comment) and Discord (a message written in a channel, a message sent by the AREA bot).

| Part        | What exists today                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server      | `GET /health/live`, `GET /health/ready` (database, Redis and worker); sign-up, sign-in and email verification under `/api/auth/*` ([docs/api/auth.md](docs/api/auth.md)); `GET /about.json` and the service catalogue `GET /services` ([docs/connectors](docs/connectors/README.md)); `/workflows` to create, list, read, turn on or off and delete a workflow, and `GET /workflows/{id}/runs` for its runs; the OpenAPI description at `/docs` |
| Worker      | A second process of the server that polls the trigger of every enabled workflow each minute, queues a run in Redis for each new event and executes it ([ADR 0001](docs/adr/0001-file-de-jobs-bullmq-redis.md))                                                                                                                                                                                                                                  |
| Database    | PostgreSQL schema for accounts, service connections, workflows and runs ([docs/database](docs/database/README.md))                                                                                                                                                                                                                                                                                                                              |
| Web         | Sign-up, email confirmation, sign-in, the list of the workflows and the workflow editor, in English and French; the APK served at `/client.apk`                                                                                                                                                                                                                                                                                                 |
| Mobile      | The server address, email sign-up and sign-in, sign-out; the screen design is in [docs/design/mobile](docs/design/mobile/README.md)                                                                                                                                                                                                                                                                                                             |
| Coming next | Real services, actions, reactions, the client screens                                                                                                                                                                                                                                                                                                                                                                                           |

## Repository layout

| Folder                | Content                                                                | Tooling                         |
| --------------------- | ---------------------------------------------------------------------- | ------------------------------- |
| `apps/api`            | NestJS 12 application server, run by Bun, port 8080                    | ESLint + Prettier, Vitest       |
| `apps/web`            | Next.js 16 web client as a static export, port 8081                    | Biome, Vitest + Testing Library |
| `apps/mobile`         | Expo SDK 58 Android client (React Native 0.88)                         | Biome, Jest (`jest-expo`)       |
| `apps/docs`           | Documentation site (Starlight on Astro)                                | Biome                           |
| `packages/api-client` | API client generated from the OpenAPI document, used by web and mobile |                                 |

```
area/
├── apps/
│   ├── api/       # src/<module>/, prisma/, test/*.e2e-spec.ts, bruno/, docker/
│   ├── web/       # src/app/ (App Router), scripts/check-client-only.ts, docker/ (nginx)
│   ├── mobile/    # src/app/ (Expo Router routes), src/__tests__/, docker/
│   └── docs/      # src/content/docs/ (pages), src/components/ (diagrams)
├── docs/          # ADRs, API, database schema, mobile design, project plan
├── .github/       # CI workflows and PR template
├── .husky/        # commit-msg and pre-commit hooks
├── biome.json     # format and lint for everything except apps/api
├── compose.yml
└── turbo.json
```

Each app has an `AGENTS.md` listing its pitfalls and where its reference documentation lives.

## Prerequisites

- [Bun](https://bun.sh) 1.4.5: the repository's package manager and the API runtime (version in `packageManager`).
- [Node.js](https://nodejs.org) 26 LTS: runs Next.js, Vitest, ESLint, Jest and Expo (version in `.node-version`).
- Docker, for the images, Compose, and the integration and end-to-end tests of the API.

## Getting started

```bash
bun install
```

A single install at the root: the repository is a Bun workspace with a single `bun.lock`. It also sets up the git hooks (husky).

The server needs PostgreSQL, Redis and an SMTP server. Copy the three environment files, fill `BETTER_AUTH_SECRET` in `apps/api/.env` and in the root `.env` (`openssl rand -base64 32`; the server does not start without it), add `DISCORD_BOT_TOKEN=<token of the Discord bot>` to both for workflows that read or post in Discord (a workflow that reads messages also needs the bot's Message Content intent, turned on in the Discord developer portal), start the three containers and apply the migrations:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
docker compose up -d postgres redis mailpit
bun run --cwd apps/api db:migrate
bun run --cwd apps/api db:generate
```

`apps/web/.env` gives the web client the address of the API (`NEXT_PUBLIC_API_URL`). `db:generate` writes the Prisma client to `apps/api/generated/`, which the seed and the server import; run it again after any change to the Prisma schema.

```bash
bun run db:seed
```

Writes the development data to that database: one account that can sign in (`dev@area.local`, password `area-dev-password`) and one workflow it owns. Running it again creates no duplicate. See [`docs/database/README.md`](docs/database/README.md#development-seed).

```bash
bun run dev
```

Starts the three apps: the API on <http://localhost:8080> (try `/health/live`), the web client on <http://localhost:8081>, and the Expo dev server for the mobile client on port 8082, since the web client holds 8081. The emails the server sends are in Mailpit, at <http://localhost:8025>. To run only one, filter with Turborepo:

```bash
bunx turbo run dev --filter=@area/api
```

The worker is not part of `bun run dev`; start it on its own:

```bash
bun run --cwd apps/api dev:worker
```

## Documentation

The developer documentation is a site in `apps/docs`: the overview of the project, the layout of the repository and one page per subsystem, with their diagrams. It is deployed to <https://nique-epi.github.io/Area/> on every push to `main` that changes the site.

```bash
bunx turbo run dev --filter=@area/docs
```

Serves the site on <http://localhost:4321/Area/>. `bun run dev` starts it with the three apps. How a page and a diagram are written is on the site, under "Writing documentation".

## Checks

| Command                    | Effect                                                                    |
| -------------------------- | ------------------------------------------------------------------------- |
| `bun run lint`             | ESLint + Prettier (API), Biome (web, mobile), the web "client only" guard |
| `bun run typecheck`        | `tsc --noEmit` in each app                                                |
| `bun run test`             | Unit tests of the three apps                                              |
| `bun run test:integration` | API integration tests, against throwaway containers                       |
| `bun run test:e2e`         | API end-to-end tests, against throwaway containers                        |
| `bun run build`            | API bundle, web static export, Android Metro bundle, documentation site   |
| `bun run check`            | All of the above, as the CI runs it                                       |

Every command accepts a filter: `bunx turbo run test --filter=@area/web`.

The integration and end-to-end tests of the API need Docker running and nothing else: they start their own PostgreSQL, Redis and Mailpit with [Testcontainers](https://node.testcontainers.org/) and never touch the services of `docker compose`.

The web app is a client of the API and nothing else: `bun run lint` fails if it contains a route handler (`src/app/**/route.ts`) or a `"use server"` directive.

## Generated API client

The web and mobile apps call the API through `@area/api-client` (`packages/api-client`), generated by [orval](https://orval.dev) from the API's OpenAPI document. Both the document (`openapi.json`) and the generated code are committed.

```bash
bun run api-client:generate
```

Run it after any change to a route or a DTO, and commit the result with that change. It builds the API without starting it (no database needed), writes `packages/api-client/openapi.json`, then regenerates `packages/api-client/src/generated/`. The API CI runs it again and fails if the committed client differs.

Each app sets the API address before its first call: `NEXT_PUBLIC_API_URL` for the web (`apps/web/.env.example`), `EXPO_PUBLIC_API_URL` for the mobile app (`apps/mobile/.env.example`).

## Docker

```bash
cp .env.example .env
docker compose up --build
```

The values of `.env.example` start a local stack as they are, except `BETTER_AUTH_SECRET`: make your own (`openssl rand -base64 32`), since it signs the sessions and encrypts the tokens of the services users plug in. Compose refuses to start when it is empty. Changing it signs everyone out and leaves the stored tokens unreadable: users plug their services in again (see [SEC-CRYPTO](docs/features/SEC-CRYPTO.md#key)).

| Service         | Role                                                                                                    | Port                    | Healthy when                    |
| --------------- | ------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------- |
| `server`        | API, with its OpenAPI description at `/docs` (JSON at `/docs/json`) and its queue dashboard at `/tasks` | 8080                    | `GET /health/ready` answers 200 |
| `worker`        | Takes the workflow runs from the Redis queue                                                            |                         | it listens to the queue         |
| `client_web`    | Web client, served by nginx; exposes the APK at `/client.apk`                                           | 8081                    | nginx answers on `/`            |
| `client_mobile` | Builds the Android APK, copies it to the shared volume, exits                                           |                         | exits, no healthcheck           |
| `postgres`      | Database, credentials read from `.env`                                                                  | 5432                    | `pg_isready` succeeds           |
| `migrate`       | Applies the pending Prisma migrations, then exits                                                       |                         | exits, no healthcheck           |
| `redis`         | Job queue of the worker                                                                                 | 6379                    | `redis-cli ping` answers        |
| `mailpit`       | Catches the emails the server sends, with a web interface                                               | 8025 (web), 1025 (SMTP) | its own `readyz` check succeeds |

`postgres`, `redis` and `mailpit` only listen on `127.0.0.1`.

Each service starts once what it needs is healthy, or has exited without an error for the two jobs:

| Service      | Waits for                                                 |
| ------------ | --------------------------------------------------------- |
| `migrate`    | `postgres` healthy                                        |
| `server`     | `migrate` done; `postgres`, `redis` and `mailpit` healthy |
| `worker`     | `migrate` done; `postgres` and `redis` healthy            |
| `client_web` | `server` healthy, `client_mobile` done                    |

```bash
docker compose ps
```

Shows the state of each service: the six long-running ones read `healthy`, `migrate` and `client_mobile` read `Exited (0)`. The server stays healthy without a worker: `GET /health/ready` then reports the worker as `degraded`.

The migrations are applied on every `docker compose up`, with no manual command: `server` and `worker` start only once `migrate` has finished without an error. The commands to run them by hand are in [docs/database](docs/database/README.md#migrations).

The three Dockerfiles (`apps/*/docker/Dockerfile`) use the repository root as their build context. The API one also builds the worker, with `--target worker`. To get the APK alone:

```bash
docker build --platform linux/amd64 -f apps/mobile/docker/Dockerfile --target apk --output . .
```

The APK is a release build signed with the debug key generated by Expo, for the `arm64-v8a` and `x86_64` ABIs.

`client_mobile` is built for `linux/amd64`, since the Android SDK tools for Linux ship only as x86_64 binaries. On an Apple Silicon Mac, Docker runs that build under emulation: give Docker Desktop more memory first (Settings → Resources). With 3.25 GB the Gradle build ran out of memory; with 10 GB it finished in about 40 minutes.

## CI

One CI per app (`.github/workflows/api-ci.yml`, `web-ci.yml`, `mobile-ci.yml`), triggered only when that app, `packages/` or the root configuration changes. Each runs lint, typecheck, tests and build, then builds the Docker image without publishing it; the mobile CI uploads the APK as an artifact. The API CI also starts the Compose stack on an empty database and replays the Bruno collection of `apps/api/bruno/` against it with `bru run`.

`docs-ci.yml` lints and builds the documentation site when `apps/docs` changes, checks its internal links, and deploys it to GitHub Pages on a push to `main`.

`repo-ci.yml` runs on every PR: commit messages (commitlint), Biome format and lint, `bun audit` (fails from a `high` vulnerability up). On a push to `main`, once those checks pass, its `mirror` job pushes every branch and tag to the Epitech repository (`EpitechPGE3-2026/G-YEP-500-NAN-5-1-area-2`). It needs the `GIT_SSH_PRIVATE_KEY` repository secret: a private SSH key with write access to that repository, authorized for the `EpitechPGE3-2026` organization's SSO.

## Conventions

- Short-lived branches named `<type>/<id>-<description>` (for example `feat/12-api-sign-up`); every change goes through a PR with one review.
- [Conventional Commits](https://www.conventionalcommits.org) with a mandatory scope, for example `feat(api): add workflow endpoint`. The `commit-msg` hook and the CI check them.
- The `pre-commit` hook runs lint-staged on the staged files.
