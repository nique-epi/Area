---
paths:
  - 'apps/api/**'
---

# RULE: The cost of a read path is COUNTED as a function of N before it ships — batching is mandatory, and never re-read what a join already loaded

## Context

Audit of the reads of the party domain (2026-08-27). Two paths serve the same data (a party, its
organizer, its cover) with two orders of magnitude between them, measured:

| Path | SQL queries |
|---|---|
| `GET /feed` (ranked page or `?ids=`) | **4, whatever N is** — the cross-cutting repo joins everything in one pass |
| `GET /party` / `GET /party/participation/me` | **3 × N** — `toResponses` loops over `toResponse`, which for each party calls `listHydrated` (co-organizers), `getPlaybackUrl` and `getCoverUrl` |

On a list of 20 parties: 4 queries on one side, about sixty on the other.

Worse, two of the three queries per party re-read a row **already in memory**:
`resolvePlaybackUrl`/`resolveCoverUrl` passed an identifier to `AssetService`, which redid a
`findByIdOrThrow` on the `MediaAsset` that the party repo had just loaded through its join
(`defaultRelations = ['video','cover','organizer']`).

In parallel, on the client side, two compensating calls had appeared for lack of fields: a
**full** `GET /party/:id` **per feed card displayed** to extract two strings from it, and the
download of the whole request queue only to keep its length.

## Mistake made

Having shipped and extended read paths without ever **counting the queries as a function of N**.
The N+1 does not show: each isolated call is correct, the loop is a `Promise.all` that looks
parallel, and the integration tests pass — they check the content, not the number of round trips.

Aggravating factor: having reasoned on the number of *endpoints* called by a screen ("4 requests")
while ignoring their unit cost and their **serialization**, whereas that is where the perceived
latency is decided.

## Root cause

The cost of a read path is a property **of the whole path**, never visible from a single file.
`toResponse` looks like a mapper; it is three queries. `getCoverUrl(id)` looks like an accessor;
it is a `SELECT`. A projection that calls a service per row is an N+1 disguised as clean
composition.

Second factor: a field missing from a payload costs nothing **to the server** — it costs a request
**to the client**, and that request appears in no backend metric.

## Rule to apply

1. **Before shipping or extending a read path, count the SQL queries as a function of N** (the
   number of rows returned) and write it in the PR. A component that grows with N is a finding,
   not a detail.
2. **No `await` towards a service or a repo inside a `map`/a projection loop.** Every cross-cutting
   resolution (identities, relations, counters, owned sub-entities) is collected over **the whole
   response** then resolved in **one** grouped call, through the batch helpers the server exposes
   (in Yuno: `findSummaries`, `getFollowedAmong`, `getFollowersAmong`, `findRefsByIds`). A
   `Promise.all` over N elements is not a batch: it is N queries launched at the same time.
3. **Never re-read by identifier an entity that a join already loaded.** If the repo joined the
   relation, the layer above works on the in-memory object. When a service of another module only
   exposes a by-id variant, **add a variant that takes the entity** and keep the old one for its
   other callers.
   ⚠️ First check that the relation is really loaded on **all** paths: an ORM foreign-key column
   (in TypeORM, a `@RelationId` such as `coverId`) is populated even when the relation (`cover`) is
   not — switching without a guard silently turns a URL into `null` there.
4. **A missing field is paid for in client requests.** Before refusing a field for its cost,
   measure what its absence costs on the other side: a full `GET` per displayed card for two
   strings is infinitely more expensive than those two strings in the payload.
5. **Look at SERIALIZATION as much as at the count.** Reads guarded by the result of a previous
   read cost one more full round trip and appear in no query counter. Measurement made on this
   product, written in the client's code: serializing four independent reads cost **the sum** of
   the latencies (~1.4 s) instead of the slowest one (~0.6 s).
6. **When two paths serve the same data at very different costs, the gap IS the finding**: it is
   not an optimization opportunity, it is the sign that the two paths do not share the same read
   code.

## Example

- ❌ **Before (incorrect)**:
  ```ts
  return Promise.all(parties.map((party) => this.toResponse(party, viewerId)));
  // toResponse → listHydrated(party.id)      : 1 query per party
  //            → assetService.getPlaybackUrl(party.videoId) : findByIdOrThrow on an asset already joined
  //            → assetService.getCoverUrl(party.coverId)    : same
  ```
- ✅ **After (correct)**: the co-organizers of **all** the parties in one query
  (`listHydratedByPartyIds`), the URLs resolved from `party.video` / `party.cover` already in
  memory (entity variants, by-id fallback where the relation may be missing), and the query count
  announced in the PR: `1 + 1 + 1` instead of `3N`.
