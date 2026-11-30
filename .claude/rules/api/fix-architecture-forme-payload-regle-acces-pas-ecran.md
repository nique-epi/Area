---
paths:
  - 'apps/api/**'
---

# RULE: The shape of a payload is decided by the ACCESS RULE of what it carries, never by the screen that consumes it — and a field only enters it if it removes a heavier request

## Context

Party domain reads project (2026-08-27). The iOS party page made four
requests, three of them serialized behind the first. I proposed inlining the guest
list into `GET /party/participation/:partyId/me`: "the server already knows if the viewer
is accepted, identical guard client-side, one fewer round trip".

The user blocked twice: "normally a pending user has access to the
participant list", then "I get the feeling we're turning endpoints into
catch-alls".

They were right on both points. The real guard on `/participants` is
`PartyRole !== NONE` (manager or **accepted** member) — a pending user is `NONE` and gets a 404. And the targeted product rule was yet a third thing. Inlining the list into
"your participation" would have **baked the parent's access rule onto the child** and removed
the place where the child's rule could evolve.

## Mistake made

Having chosen the shape of a payload based on **the screen that consumes it** ("the page paints
all of that at once") instead of **the access rule of the data** ("who has the right to read
this, and for what reason").

Aggravating factor: I justified the merge with an "identical guard" that I hadn't measured.
The two guards only coincided by accident of the moment, and the product wanted
precisely to make them diverge.

## Root cause

Confusion between two grouping axes that look alike on a diagram and have nothing
to do with each other over time:

- **by screen** — what a view paints in one render. Changes with every redesign.
- **by resource** — what shares an access rule and a lifecycle. Changes when the
  product changes its mind about _who has the right_.

A payload grouped by screen freezes an interface composition into the contract, and absorbs
the access rules of everything it carries: the sub-resource loses its own authority.
A payload grouped by resource survives redesigns and keeps a single authority per rule.

## Rule to apply

1. **Two criteria, to apply in this order, before adding anything to a payload:**
   - **A FIELD enters it if it removes a request that would transport strictly more.**
     `shareUrl` (a string) replaces an entire `GET /party/:id`: it enters. A count
     (an integer) replaces downloading a whole list: it enters. A field that
     removes no request isn't judged on this — it's judged on correctness (see
     `fix-process-defaut-visible-jamais-classe-mineur-ni-descope-seul.md`), and the fact that it
     costs requests is solved by **batching**, not by removing it.
   - **A SUB-RESOURCE does NOT enter it if it has its own access rule.** Test: can
     we imagine the product changing who reads it, without changing who reads the parent? If
     yes, it stays a route.
2. **Never claim that two guards "are identical" without having read both of them
   in the service** (not in the doc, not in the method name, not in the
   client code that calls them). A coincidence of guards at a given moment is not a property
   of the system.
3. **A client-side guard is not a guard.** A client that refrains from calling
   (`guard isAccepted`) documents a UI intent, not a security rule. Never
   cite a client guard as justification for a server-side merge.
4. **Before inventing a shape, look for the one the repo already applies.** Here phase 8
   (`.planning/phases/08-profile-reads-reorg-feed-hydration/08-SPEC.md`) had already settled
   this for the profile: **thin lists + a batch hydration endpoint (`GET /feed?ids=`)
   - a single shared admission predicate** (`party-admission.helper.ts`, invariant
     "list ⊆ hydratable", decision D10). Reusing it beats reinventing it.
5. **But don't force the analogy either.** Batch hydration solves "N cards, one
   request". A page that displays **one** resource and its four sub-resources is a
   different problem: its cascade is broken by **parallelizing the calls**, not by
   merging them. Name the problem before choosing the pattern.
6. **When a payload must serve two audiences with two different rights, serve TWO SEPARATE
   BLOCKS, never a list with optional fields.** A row whose username is
   "sometimes there" forces every client to handle the polymorphism forever; two
   named blocks (`participants` / `avatars`) stay honest about what they contain and
   let the client branch on presence.

## Example

- ❌ **Before (incorrect)**: "The participants are in the page header, and the server
  already knows if the viewer is accepted — we put them in `/me`, identical guard, one RTT
  less." (The two guards weren't identical, and the merge would have prevented the
  list's access rule from evolving independently.)
- ✅ **After (correct)**: "The guest list has its own access rule, which the product
  wants to evolve — it stays a route. The cascade is broken client-side by launching the
  four reads in parallel and letting each endpoint apply its guard. And on the
  guest route, a pending user receives a **second block** (`avatars` + `total`), not a
  degraded version of the first."
