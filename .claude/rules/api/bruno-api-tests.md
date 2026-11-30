---
paths:
  - 'server/**'
---

# RULE: Every added or modified API route generates/maintains its Bruno test file, organized by route in `server/bruno/`

## Objective

Every HTTP endpoint of the application server must have a corresponding `.bru` file,
directly usable in the [Bruno](https://www.usebruno.com/) app, so the API can be explored
and documented without guessing the URL, payload, or auth from the route code. The web and
mobile clients only talk to the server through this API: the collection is the quickest way
to see what they can call. (Rule taken from the Novra project.)

## Location

`server/bruno/` is the project's Bruno collection. Co-located with the server (same
lifecycle, same PR) — not at the repo root, not in the end-to-end tests.

Structure: one folder per server module/resource (mirroring the server's module layout once
it exists), and inside it one `.bru` file per route.

```
server/bruno/
├── bruno.json
├── environments/
│   └── local.bru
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

- Every new route gets its `.bru` in the **same commit/PR** as the route.
- Any signature change to an existing route (params, body, query, auth headers, status code)
  updates the corresponding `.bru` — a `.bru` out of sync with the real route is a defect, on
  the same footing as false API documentation (cf.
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

`server/bruno/environments/local.bru` defines `baseUrl` pointing to the local instance (the
server on port `8080` from `docker compose up`, e.g. `http://localhost:8080`, plus the global
route prefix if the server sets one). An additional environment per real deployment target
only once that target exists — don't preempt a staging/prod that isn't provisioned yet.

## CI

Once a CI workflow exists, it runs the whole collection (`bru run --env local`) against a
real server and database on every PR/push that touches `server/`, so the `tests { ... }`
blocks are real assertions, not just documentation. Until then, run the collection locally
before opening a PR that touches a route, and say so in the PR.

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

## What this rule does NOT replace

- The server's unit and end-to-end tests remain the regression suite for behavior that needs
  setup beyond a request (fixtures, multiple users, error paths, hooks triggering reactions).
- Bruno also serves manual exploration and living documentation of the API.

## Example

- ❌ **Before (incorrect)**: a `POST /auth/sign-up` route added on the server, no associated
  Bruno file — the only way to test it manually is to guess the URL and payload from the code.
- ✅ **After (correct)**: `server/bruno/auth/sign-up.bru` added in the same PR, with
  `url: {{baseUrl}}/auth/sign-up`, an example body, and an assertion
  `expect(res.getStatus()).to.equal(201)` (the status the route really returns).
