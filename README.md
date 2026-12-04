# AREA

[![API CI](https://github.com/nique-epi/area/actions/workflows/api-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/api-ci.yml)
[![Web CI](https://github.com/nique-epi/area/actions/workflows/web-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/web-ci.yml)
[![Mobile CI](https://github.com/nique-epi/area/actions/workflows/mobile-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/mobile-ci.yml)
[![Repo CI](https://github.com/nique-epi/area/actions/workflows/repo-ci.yml/badge.svg)](https://github.com/nique-epi/area/actions/workflows/repo-ci.yml)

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
- `GET /about.json`, on the server, will describe the client host, the current time and every service with its actions and reactions: it is the contract of what the platform offers.

### Status

For now the repository holds the foundation: the three apps start, are tested, build, and run with Docker Compose. No feature is written yet.

| Part        | What exists today                                         |
| ----------- | --------------------------------------------------------- |
| Server      | `GET /health/live`, which answers `{ "status": "ok" }`    |
| Web         | A home page, and the APK served at `/client.apk`          |
| Mobile      | A home screen                                             |
| Coming next | Accounts, services, actions, reactions, `GET /about.json` |

## Repository layout

| Folder        | Content                                             | Tooling                         |
| ------------- | --------------------------------------------------- | ------------------------------- |
| `apps/api`    | NestJS 12 application server, run by Bun, port 8080 | ESLint + Prettier, Vitest       |
| `apps/web`    | Next.js 16 web client as a static export, port 8081 | Biome, Vitest + Testing Library |
| `apps/mobile` | Expo SDK 58 Android client (React Native 0.88)      | Biome, Jest (`jest-expo`)       |
| `packages/*`  | Code shared between the apps (empty for now)        |                                 |

```
area/
├── apps/
│   ├── api/       # src/<module>/, test/*.e2e-spec.ts, docker/
│   ├── web/       # src/app/ (App Router), scripts/check-client-only.ts, docker/ (nginx)
│   └── mobile/    # src/app/ (Expo Router routes), src/__tests__/, docker/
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
- Docker, for the images and Compose.

## Getting started

```bash
bun install
```

A single install at the root: the repository is a Bun workspace with a single `bun.lock`. It also sets up the git hooks (husky).

```bash
bun run dev
```

Starts the three apps: the API on <http://localhost:8080> (try `/health/live`), the web client on <http://localhost:8081>, and the Expo dev server for the mobile client. To run only one, filter with Turborepo:

```bash
bunx turbo run dev --filter=@area/api
```

## Checks

| Command             | Effect                                                                    |
| ------------------- | ------------------------------------------------------------------------- |
| `bun run lint`      | ESLint + Prettier (API), Biome (web, mobile), the web "client only" guard |
| `bun run typecheck` | `tsc --noEmit` in each app                                                |
| `bun run test`      | Unit tests of the three apps                                              |
| `bun run test:e2e`  | API end-to-end tests                                                      |
| `bun run build`     | API bundle, web static export, Android Metro bundle                       |
| `bun run check`     | All of the above, as the CI runs it                                       |

Every command accepts a filter: `bunx turbo run test --filter=@area/web`.

The web app is a client of the API and nothing else: `bun run lint` fails if it contains a route handler (`src/app/**/route.ts`) or a `"use server"` directive.

## Docker

```bash
docker compose up --build
```

| Service         | Role                                                          | Port |
| --------------- | ------------------------------------------------------------- | ---- |
| `server`        | API                                                           | 8080 |
| `client_web`    | Web client, served by nginx; exposes the APK at `/client.apk` | 8081 |
| `client_mobile` | Builds the Android APK, copies it to the shared volume, exits |      |

The three Dockerfiles (`apps/*/docker/Dockerfile`) use the repository root as their build context. To get the APK alone:

```bash
docker build -f apps/mobile/docker/Dockerfile --target apk --output . .
```

The APK is a release build signed with the debug key generated by Expo, for the `arm64-v8a` and `x86_64` ABIs.

## CI

One CI per app (`.github/workflows/api-ci.yml`, `web-ci.yml`, `mobile-ci.yml`), triggered only when that app, `packages/` or the root configuration changes. Each runs lint, typecheck, tests and build, then builds the Docker image without publishing it; the mobile CI uploads the APK as an artifact.

`repo-ci.yml` runs on every PR: commit messages (commitlint), Biome format and lint, `bun audit` (fails from a `high` vulnerability up).

## Conventions

- Short-lived branches named `<type>/<id>-<description>` (for example `feat/12-api-sign-up`); every change goes through a PR with one review.
- [Conventional Commits](https://www.conventionalcommits.org) with a mandatory scope, for example `feat(api): add workflow endpoint`. The `commit-msg` hook and the CI check them.
- The `pre-commit` hook runs lint-staged on the staged files.
