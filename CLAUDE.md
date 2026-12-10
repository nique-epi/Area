# AREA — CLAUDE.md

Project context for Claude Code.

## The project

AREA (Epitech tek3) is an automation platform in the spirit of IFTTT / Zapier: a user connects
**services** (GitHub, Google, Discord…) and builds **AREAs**, each one linking an **Action** of a
service (the trigger) to a **REAction** of another service. The application server watches the
actions through **hooks** and runs the linked reactions.

Three parts, each one a deliverable, and a documentation site, in a TypeScript monorepo (Bun
workspace + Turborepo):

| Part               | Folder        | Stack                                                | Role                                                                    |
| ------------------ | ------------- | ---------------------------------------------------- | ----------------------------------------------------------------------- |
| Application server | `apps/api`    | NestJS (ESM) run by Bun, Vitest, ESLint + Prettier   | All the business logic, REST API, the only part that calls the services |
| Web client         | `apps/web`    | Next.js static export served by nginx, Vitest, Biome | UI in a browser, talks to the API only                                  |
| Mobile client      | `apps/mobile` | Expo (React Native) with Expo Router, Jest, Biome    | Android app, talks to the API only                                      |
| Documentation site | `apps/docs`   | Starlight on Astro, Mermaid, Biome                   | Developer documentation, deployed to GitHub Pages                       |
| Shared code        | `packages/*`  | (empty for now)                                      | Code shared between the apps                                            |

Exact versions are in each app's `package.json`; the README lists them. Each app has an
`AGENTS.md` (imported by its `CLAUDE.md`) with its own traps: read it before touching the app.

Invariants from the subject:

- **The clients hold no business logic.** They display and forward; every rule lives in the API.
  `bun run lint` enforces part of it on the web: no route handler (`src/app/**/route.ts`), no
  `"use server"`.
- **`compose.yml` at the root** builds and runs the three parts: `server` on port `8080`,
  `client_web` on port `8081`, and `client_mobile` builds the APK into a volume shared with the
  web client, which serves it at `/client.apk`. A one-off `migrate` service applies the Prisma
  migrations before `server` starts.
- **`GET /about.json`** on the API describes the client host, the current time and every service
  with its actions and reactions. It is the contract of what the platform offers.

## Repo layout

```
area/
├── apps/
│   ├── api/       # NestJS: src/<module>/, test/*.e2e-spec.ts and test/containers/, bruno/, docker/
│   ├── web/       # Next.js App Router: src/app/, scripts/check-client-only.ts, docker/ (nginx)
│   ├── mobile/    # Expo: src/app/ (routes only), src/features/, src/core/, src/__tests__/, docker/
│   └── docs/      # Starlight: src/content/docs/ (pages), src/components/ (diagrams), src/styles/
├── packages/      # shared code (empty)
├── .claude/       # rules/ and skills/ for agents (see below)
├── .github/       # workflows (api-ci, web-ci, mobile-ci, docs-ci, repo-ci) and PR template
├── .husky/        # commit-msg (commitlint), pre-commit (lint-staged)
├── biome.json     # format + lint of everything except apps/api (Markdown included)
├── commitlint.config.ts
├── compose.yml
└── turbo.json
```

## Commands

Install once at the root: `bun install` (one `bun.lock`; it also installs the husky hooks).

| Goal              | Command                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------- |
| Run in dev        | `bun run dev` (all apps), `bunx turbo run dev --filter=@area/api` (one app)                   |
| Lint              | `bun run lint` (ESLint + Prettier on the API, Biome on web and mobile, client-only check)     |
| Typecheck         | `bun run typecheck`                                                                           |
| Unit tests        | `bun run test`                                                                                |
| API integration   | `bun run test:integration` (Docker running: Testcontainers starts PostgreSQL, Redis, Mailpit) |
| API e2e tests     | `bun run test:e2e` (same containers)                                                          |
| Build             | `bun run build` (API bundle, web static export, Android Metro bundle, documentation site)     |
| Everything, as CI | `bun run check`, plus `bunx biome ci .` (what `repo-ci.yml` runs on every PR)                 |
| One app only      | any task as `bunx turbo run <task> --filter=@area/api` (or `@area/web`, `@area/mobile`)       |
| Docker            | `docker compose up --build`                                                                   |
| Database          | `bun run db:migrate --name <change>`, `bun run db:deploy`, `bun run db:status`                |
| Mobile dependency | `bunx expo install <package>` from `apps/mobile`, never `bun add`                             |

CI: one workflow per app (`api-ci.yml`, `web-ci.yml`, `mobile-ci.yml`: lint, typecheck, tests,
build, Docker image; the API one runs its unit tests and its container-backed integration and e2e
tests in two separate jobs; the mobile one uploads the APK), triggered only when that app, `packages/`
or the root config changes; `docs-ci.yml` lints and builds the documentation site and deploys it to
GitHub Pages on a push to `main`; `repo-ci.yml` runs commitlint on the PR's commits, `biome ci .` and
`bun audit` on every PR, and on a push to `main` its `mirror` job pushes every branch and tag to
the Epitech repository with the `GIT_SSH_PRIVATE_KEY` secret.

Never report a gate as green without having read its real output.

## Conventions and git workflow

- `.claude/rules/` is organized in subfolders by domain (`api/`, `mobile/`, `ui/`, `ci/`, `code-style/`,
  `testing/`, `files/`) plus four cross-cutting ones (`process/`, `reasoning/`, `interpretation/`, `shell/`).
  Each file is an isolated rule born from a real mistake, written in English. A violated rule is a
  defect, not a preference.
- Rules in `process/`, `reasoning/`, `interpretation/` and `shell/` have no `paths` frontmatter and load in **every**
  session. Rules in the domain subfolders carry a `paths:` frontmatter field and load only when
  Claude reads a matching file (see Claude Code's [memory docs](https://code.claude.com/docs/en/memory),
  "Path-specific rules"). Situational rules live in skills under `.claude/skills/`
  (`code-review`, `git-safety`, `commit-and-pr`, `document-feature`) and load when their description
  matches the task.
- `.claude/agents/code-reviewer.md` is the review subagent; `.claude/settings.json` wires the hooks
  of `.claude/hooks/review-gate.ts`, which ask for that review when a turn ends on committed,
  unreviewed feature work and refuse `git push` / `gh pr create` until the branch's HEAD has a
  recorded review that is not `NO-GO`. `.claude/workflows/feature-review.js` is the deeper,
  multi-agent review, run on demand with `/feature-review`. The hooks need `bun` on the `PATH`.

| Situation               | Rule to apply                                                                                                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Write a plan            | `.claude/rules/process/fix-format-plan-shows-all-code-and-explains-it.md` (industry approaches first, all the code, a usage example)                                                         |
| Write code              | `.claude/rules/process/official-docs-first.md` (read the official docs of the framework or service before touching code)                                                                     |
| Commit                  | skill `commit-and-pr`, `.claude/rules/process/fix-process-pas-de-co-author-commit.md` (never a `Co-Authored-By` trailer)                                                                     |
| Name a branch           | `.claude/rules/process/fix-process-nom-de-branche-type-slash-description.md` (`<type>/<id>-<description>`)                                                                                   |
| Open a PR               | skill `commit-and-pr` (PR in English, draft until validated)                                                                                                                                 |
| Finish a feature        | subagent `code-reviewer` before announcing it ready or pushing (skill `code-review`); `/feature-review` for a large or cross-app branch                                                      |
| Finish a mobile change  | `.claude/rules/mobile/fix-process-agent-tests-the-app-on-the-emulator.md` (build, install and run the on-screen table on the Android emulator yourself)                                      |
| Document a feature      | skill `document-feature`, before committing the feature or opening its pull request (pages of `apps/docs`, `docs/`, README, diagrams)                                                        |
| Review code             | skill `code-review`, run through the subagent `code-reviewer`                                                                                                                                |
| Add/change an API route | `.claude/rules/api/fix-architecture-routes-rest-conventions.md`, `.claude/rules/api/swagger-api-docs.md` (Swagger decorators), `.claude/rules/api/bruno-api-tests.md` (one `.bru` per route) |
| Add mobile code         | `.claude/rules/mobile/fix-architecture-mobile-feature-first.md` (feature-first layout, `src/app/` = routes only)                                                                             |
| Add an API module       | skill `architecture-module-conventions` (in `apps/api/.claude/skills/`, loaded once a file under `apps/api/` is read)                                                                        |
| Write an API test       | skill `write-unit-tests` (pure logic, no mocks) or `write-integration-tests` (real DI and database)                                                                                          |
| Write a client test     | `.claude/rules/testing/fix-process-client-tests-use-no-mock.md` (no mock: the real app against a local HTTP server)                                                                          |
| Show a screen in a PR   | `.claude/rules/process/fix-process-pr-shows-its-screenshots.md` (screenshots on a `pr-media/<branch>` branch, linked by SHA)                                                                 |
| Make a mistake          | `.claude/rules/process/errors-learning.md` (the mistake produces a new rule, filed under the matching subfolder)                                                                             |

- Commits follow Conventional Commits with a **mandatory** scope (`api`, `web`, `mobile`,
  `workspace`, `docker`, `workflows`, `tooling`…, see the `commit-and-pr` skill); commitlint
  checks them in the `commit-msg` hook and in `repo-ci.yml`. No `Co-Authored-By` trailer and no
  mention of an AI tool in commits or pull requests.
- Pull requests use `.github/PULL_REQUEST_TEMPLATE.md` (Summary, Changes, Type of Change, Testing,
  Checklist) and need one review.
- No code comments in the apps: the why goes in the commit body and the PR description.
- Conversation in French; code, commits and pull requests in English.
