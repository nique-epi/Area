---
paths:
  - 'apps/api/**'
---

# RULE: Structural artifacts are named after the DATA / DOMAIN they serve, never after a process or jargon

## Context

Three naming corrections by the user on the same project (join flow v3):

1. `party_note` → entity **`Note`** (redundant module prefix).
2. `PushCopy` / `push-copy.constants.ts` → **`PushMessage`** ("copy" = English-speaking
   marketing jargon, opaque to the reader).
3. `FeedHydrationRepo` / `feed-hydration.repo.ts` → **`FeedItemRepo`** ("hydration" is a
   **service-layer process**, not data; the user: "this makes no sense…
   naming needs to be consistent").

## Mistake made

Naming structural artifacts (repo, constants, entity) after **the process that
uses them** or after **jargon** (hydration, copy) instead of the **data or business concept
they represent**. Case 3 aggravated: the repo was named by symmetry with the existing
helper (`feed-hydration.helper.ts`) — local consistency with a neighbor took priority over
the layer's semantics.

## Root cause

The name was derived from **the caller's point of view** ("this repo serves hydration") instead
of the point of view of the layer itself ("this repo reads feed items"). A repo doesn't
know who consumes it; its name shouldn't encode the usage.

## Rule to apply

1. **A `*.repo.ts` is named after the data it serves** (`<entity>.repo.ts` — the entity
   can be an ORM entity or a read-model entity, e.g. `feed-item.repo.ts` which reads the
   rows behind `FeedItemDto`). Never after a process (`hydration`, `mapping`,
   `enrichment`, `sync`) nor after its consumer.
2. **Process names are reserved for process artifacts**: a helper/service that
   orchestrates a hydration can be called `feed-hydration.helper.ts` — that's correct for
   IT, because it IS the process. The helper↔repo symmetry isn't done on the
   process name but on the data: `feed-hydration.helper.ts` consumes `feed-item.repo.ts`.
3. **Zero jargon in names** (copy, hydration, payload, blob…) when a domain term
   exists: `message`, `item`, `zone`, `device`. Test: a dev discovering the repo must
   understand the file's content from its name, without knowing the pipeline.
4. Cumulative reminders from previous corrections: no redundant module prefix
   (`Note`, not `PartyNote`, in `party/note/`); suffix = layer role
   (`.repo`, `.helper`, `.service`), never an invented role.

## Example

- ❌ **Before (incorrect)**: `repos/feed-hydration.repo.ts` (`FeedHydrationRepo`) — named
  after the calling process; `push-copy.constants.ts` (`PushCopy`) — jargon.
- ✅ **After (correct)**: `repos/feed-item.repo.ts` (`FeedItemRepo`) — named after the
  data served; `push-message.constants.ts` (`PushMessage`) — domain term.
