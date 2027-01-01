---
paths:
  - 'apps/api/**'
---

# RULE: Every added or modified API route generates/maintains its Bruno test file, organized by route in `apps/api/bruno/`

## Objective

Every HTTP endpoint of the NestJS application server (`apps/api`) must have a corresponding `.bru` file,
directly usable in the [Bruno](https://www.usebruno.com/) app, so the API can be explored
and documented without guessing the URL, payload, or auth from the route code. The web and
mobile clients only talk to the server through this API: the collection is the quickest way
to see what they can call. (Rule taken from the Novra project.)

## Location

`apps/api/bruno/` is the project's Bruno collection. Co-located with the API (same
lifecycle, same PR) — not at the repo root, not in `apps/api/test/` (the Vitest e2e suite).

Structure: one folder per NestJS module/resource, mirroring `apps/api/src/<module>/`
(today only `health/`), and inside it one `.bru` file per controller route.

```
apps/api/bruno/
├── bruno.json
├── environments/
│   └── local.bru
├── health/
│   └── get-liveness.bru    # GET /health/live
├── about/
│   └── get-about.bru       # GET /about.json
└── <module>/               # e.g. auth/, services/, areas/…
    └── <route-name>.bru
```

File naming: `<action>.bru` in kebab-case describing the behavior, not the raw HTTP method
when a business verb is clearer (`sign-up.bru`, `get-user.bru`, `create-area.bru`,
`delete-area.bru`, `connect-service.bru`). No ticket suffix (cf.
`code-style/fix-format-commentaires-anglais-minimal-sans-tickets.md`).

## When to generate / update

- Every new route (`@Get`/`@Post`/`@Patch`/`@Put`/`@Delete` in a NestJS controller) gets its
  `.bru` in the **same commit/PR** as the controller.
- Any signature change to an existing route (params, body, query, auth headers, status code)
  updates the corresponding `.bru` — a `.bru` out of sync with the real route is a defect, on
  the same footing as a false Swagger doc (cf. `swagger-api-docs.md`) (cf.
  `testing/fix-process-test-vert-qui-verrouille-un-defaut-et-fake-trop-deterministe.md` on the
  idea that a verification artifact must describe the real behavior, not a frozen version).
- A deleted route removes its `.bru`.

## Expected content of a `.bru` file

- `meta`: request name + `type: http`.
- `method`, `url` — always built on the `{{baseUrl}}` environment variable, never a hardcoded
  URL (cf. `code-style/fix-architecture-urls-et-valeurs-magiques-en-constantes.md`).
- `headers` / Bruno auth block if the route is protected (bearer/cookie via environment
  variable) — never a hardcoded token in the file, and never a real OAuth token of a
  third-party service.
- `body`: a minimal, valid example payload when the route expects one.
- `tests { ... }` (Bruno JS block): at least one assertion on the expected status code, and on
  the shape of the response when it's meaningful (presence of a key field — for `about.json`,
  `client.host`, `server.current_time` and `server.services`). Assertion on what the product
  requires, not on the output observed once (cf.
  `testing/fix-process-test-vert-qui-verrouille-un-defaut-et-fake-trop-deterministe.md`).

## Environments

`apps/api/bruno/environments/local.bru` defines `baseUrl` pointing to the local instance on
port `8080` (`bunx turbo run dev --filter=@area/api`, or the `server` service of
`docker compose up`): `http://localhost:8080`, plus the global route prefix if `main.ts` ever
sets one (it sets none today). An additional environment per real deployment target
only once that target exists — don't preempt a staging/prod that isn't provisioned yet.

## CI

The `bruno` job of `.github/workflows/api-ci.yml` starts the stack of `compose.yml` (server,
worker, PostgreSQL, Redis, Mailpit, migrations) on an empty database, then runs
`bru run -r --env local` from `apps/api/bruno/`: every `tests { ... }` block is an assertion of
the PR, and one failure turns the check red. The job generates its secrets at run time; the
environment holds none. To replay it before pushing, from the repository root with Docker running:

```bash
docker compose up --detach --build server worker
```

then, from `apps/api/bruno/`, `bru run -r --env local` (Bruno CLI installed with
`npm install --global @usebruno/cli`, never through `npx`, which runs from the nearest
`package.json`, `apps/api`, where `bru` finds no collection).

- Requests run in alphabetical folder order, then by `seq`. A request that needs a session
  relies on the session opened by an earlier request (e.g. `auth/sign-up`): keep that ordering
  in mind when adding folders.
- A request that ends a session (sign-out) is followed by one that opens a new one, or every
  request after it runs unauthenticated.
- A request that creates a unique resource (an account with a fixed email) only passes on an
  empty database: CI starts from one; locally, reset the database or vary the value.
- Routes that call a third-party service (OAuth callback, a REAction) can't be asserted in CI
  without a real account: their `.bru` still exists for manual use, and their `tests` block
  asserts only what doesn't depend on the service.
- A value a human reads elsewhere (the verification token of an email) is fetched by a
  `script:pre-request` block, never pasted: `auth/verify-email.bru` reads it from Mailpit
  (`mailpitUrl`).
- Scripts run in Bruno's safe mode (the default of the CLI and of the app): no `URL`, no
  `require`. A test written with them fails with `'URL' is not defined`; parse the string instead.
- A Better Auth route called with the session cookie sends `Origin: {{baseUrl}}`: the production
  server answers 403 `MISSING_OR_NULL_ORIGIN` without it, while the e2e suite never sees it
  (Better Auth skips the check when `NODE_ENV` is `test`).

## What this rule does NOT replace

- The API's unit tests (`*.spec.ts`, beside the code) and e2e tests (`apps/api/test/*.e2e-spec.ts`,
  Vitest + supertest) remain the regression suite for behavior that needs
  setup beyond a request (fixtures, multiple users, error paths, hooks triggering reactions).
- Bruno also serves manual exploration and living documentation of the API.

## Example

- ❌ **Before (incorrect)**: a `POST /auth/sign-up` route added in `AuthController`, no associated
  Bruno file — the only way to test it manually is to guess the URL and payload from the code.
- ✅ **After (correct)**: `apps/api/bruno/auth/sign-up.bru` added in the same PR, with
  `url: {{baseUrl}}/auth/sign-up`, an example body, and an assertion
  `expect(res.getStatus()).to.equal(201)` (the status the route really returns).
