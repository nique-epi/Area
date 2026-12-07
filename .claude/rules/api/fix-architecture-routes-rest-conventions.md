---
paths:
  - 'apps/api/**'
---

# RULE: Every HTTP route follows the same REST conventions — resource nouns, the right verb, the right status code — and every deviation is written down

## Context

A review of the first routes of `apps/api` (`/outings`, `/users/:id`, `/sports`, `/me`, `/health`)
found the API at level 2 of the Richardson maturity model (resources, HTTP verbs, status codes,
no server-side state): good, but nothing in `.claude/rules/` said so. The review also found
two inconsistencies that only a convention could have prevented: `DELETE /me` answered `400`
for a wrong password (a client cannot tell it from a malformed body, and a `401` would be read
by the mobile app as an expired session), and `SportController` had no Swagger decorators
while every other controller had them.

## Mistake made

No mistake in production. The gap was the absence of a written convention, so each route was
designed from the last one written (cf. `fix-raisonnement-forme-input-endpoint-deduite-dun-seul-precedent.md`).

## Root cause

REST is a style, not a standard: nothing in NestJS enforces it. A route that is "close enough"
compiles, passes its tests and ships.

## Rule to apply

1. **A URL names a resource, never an action.** Plural noun for a collection (`/outings`,
   `/sports`), the id for one element (`/users/:id`). No verb in the path
   (`/createOuting`, `/deleteAccount`). Nesting expresses ownership
   (`/outings/:id/participations`), at most two levels deep.
2. **The verb carries the action**, with its HTTP semantics:

   | Verb     | Use                                          | Safe | Idempotent |
   | -------- | -------------------------------------------- | ---- | ---------- |
   | `GET`    | read, never any side effect                  | yes  | yes        |
   | `POST`   | create, or a command that fits no other verb | no   | no         |
   | `PUT`    | replace the whole resource                   | no   | yes        |
   | `PATCH`  | change some fields                           | no   | no         |
   | `DELETE` | remove                                       | no   | yes        |

3. **The status code says the result; the body never contradicts it.** Never `200` with
   `{ "error": … }`.
   - `200` read or update with a body, `201` creation (`@HttpCode(HttpStatus.CREATED)`),
     `204` success with no body.
   - `400` malformed or invalid input, `401` no valid session, `403` authenticated but refused
     (including a failed re-confirmation of the password), `404` unknown resource, `409`
     conflict with the current state.
   - **A failed password confirmation on an authenticated route is `403`, not `401`**: the
     mobile app treats `401` as "session expired" and signs the user out.
4. **A `201` carries a `Location` header** pointing to the created resource, as soon as a
   `GET` for that resource exists (RFC 9110 §15.3.2 and §10.2.2). A `Location` pointing to a
   route that answers `404` is worse than none: add it in the same PR as the `GET`.
5. **`/me` is the sanctioned alias for "the authenticated user"** (`GET /me`, `DELETE /me`).
   It never takes an id, and every other user goes through `/users/:id`.
6. **A `DELETE` may carry a body only to confirm the caller's identity** (`DELETE /me` with the
   password). RFC 9110 §9.3.5 gives a `DELETE` body no defined semantics, so it must never
   change which resource is targeted, and the route is proven end to end (e2e + Bruno).
   Any other input goes in the path or the query string.
7. **No state between requests**: the session comes from the bearer token or cookie read by
   the guard, never from a server-side variable.
8. **Each route documents every status code it can answer** in the Swagger docs (cf. `swagger-api-docs.md`) and in its Bruno file (cf. `bruno-api-tests.md`). A new status code, such as the `403`
   of a wrong password, is documented in the same change.
9. **A deviation is written next to the route** (a comment saying why) **and in this rule**,
   never discovered by the next reader.

## Recorded deviations

- **`/api/auth/*` is Better Auth's, not ours.** Its routes are the library's own, in RPC style
  (`POST /api/auth/sign-in/email`, `POST /api/auth/sign-out`, `GET /api/auth/get-session`…),
  with verbs in the path and its own status codes. The team decided (2026-12-03) to keep them
  as the library ships them rather than wrap them in a REST facade. Better Auth offers no way
  to rename them (only `basePath` and `disabledPaths`). The comment sits next to the mounting
  in `apps/api/src/auth/auth.module.ts`, where `@thallesp/nestjs-better-auth` mounts them. This exception covers only these routes: every controller
  the team writes follows the rules above.

## Example

- ❌ **Before (incorrect)**: `POST /api/deleteOutings` answering `200 { "ok": false }`, or
  `DELETE /me` answering `400` for both a missing and a wrong password.
- ✅ **After (correct)**: `DELETE /outings/:id` → `204`; `DELETE /me` → `400` when the password
  is missing, `403` when it is wrong, `204` when deleted.
