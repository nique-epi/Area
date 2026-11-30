---
paths:
  - 'apps/api/**'
---

# RULE: Widening a projection widens ALL the routes that serve it — re-audit the guard of each one, starting with those already known to lack one

## Context

"Organizer identity" PR (2026-08-27). It widens `CoOrganizerResponseDto` →
`OrganizerResponseDto`: three fields become six (adding `firstName`, `isFollowing`,
`followsViewer`).

**Two days earlier, in the same conversation, I myself had found and flagged that
`GET /party/:id/co-organizers` has no per-resource guard** — no `@CurrentUser`, no
visibility check, any authenticated account obtaining the identity of the
co-organizers of any party id, draft or banned included. I had
classified it as "out of scope for the plan, deserves an issue" and moved on.

The PR then added a `@CurrentUser` to this route — to resolve the follow edges —
**without ever adding the guard**. Result: a route that was already leaking started
serving more (first name + edges), and to a now-identified viewer. The review classified
it as `Critical` and blocked the merge.

## Mistake made

Having treated "this route has no guard" as **debt to be ticketed** instead of a
**constraint on the work in progress**, when the work in progress consisted precisely
of enriching what this route returns. Both pieces of information were in my head a few
hours apart and I didn't connect them.

Aggravating factor: my own execution brief listed this route as "11th surface, the
compiler will catch it on its own" — so I thought about the **type**, not the **access**.
The compiler flags a DTO that changes shape; it never flags a missing guard.

## Root cause

A projection doesn't belong to the route that motivated its widening: it belongs
to **all** the routes that serve it. The blast radius of a DTO change is the radius of the DTO,
not that of the user story. And a missing guard is invisible in a diff — it's
nowhere, so it doesn't appear on any modified line.

Second factor: the word "ticket it" defuses. Once a defect has a promised issue,
it stops being an obstacle in the mind; it becomes an object already filed away. That's
exactly when it needs to be brought back up.

## Rule to apply

1. **Before widening a shared DTO, list ALL the routes that serve it, and for
   each one check the access guard in the service** — not the doc, not the method
   name, not the neighboring route. The starting grep is the class name, not the
   feature name.
2. **An access defect flagged in a conversation remains a constraint until it is
   fixed.** If it touches a surface that the current PR modifies — even remotely, even
   "just the DTO" — it enters the PR or it blocks the merge. Never say "out of
   scope" for an access hole on a route that the PR makes more verbose.
3. **Never rely on the compiler for an access question.** It catches shapes,
   never rights. A surface "that the compiler will catch" is flagged on its
   type and **silent on its guard**: it's the worst of both worlds, because it looks
   handled.
4. **A facet of a resource answers exactly the viewers that the resource
   answers** — never more. If `GET /x/:id` applies three assertions, `GET /x/:id/facet`
   applies the same. The way to guarantee this is **a shared, called guard**, not
   three copied assertions: here, a public `assertReadableByViewer` method that both
   paths go through.
5. **When the shared guard would create a module cycle**, that's not a reason to do
   without it: it's the signal to move the entry point (here, the controller calls the
   service that already owns the guard, rather than the service that only owns the
   data).
6. **The test that closes an access hole needs its control.** Asserting that a
   stranger gets a 404 proves nothing alone — the guard could be throwing for everyone.
   You need, in the same file, an owner reading their unpublished resource and a
   stranger reading a published resource. Three tests, or none.

## Example

- ❌ **Before (incorrect)**: "`GET /party/:id/co-organizers` has no guard — out of scope
  for the plan, deserves an issue." Then, in the following PR: adding a
  `@CurrentUser` to this route to resolve the follow edges, and a `firstName` to the
  DTO it returns. The hole stayed open and widened.
- ✅ **After (correct)**: the grep starts from `CoOrganizerResponseDto`, finds the routes that
  serve it, and finds that one of them has no guard → it enters scope.
  `PartyService.assertReadableByViewer` becomes public, `findByIdForViewer` and
  `listCoOrganizersForViewer` both go through it, and three tests prove that the
  guard discriminates instead of rejecting everyone.
