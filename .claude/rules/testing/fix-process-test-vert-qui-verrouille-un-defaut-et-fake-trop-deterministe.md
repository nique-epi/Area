---
paths:
  - '**/*.{spec,test}.*'
  - '**/test/**'
  - '**/tests/**'
  - '**/__tests__/**'
  - '**/*_test.*'
---

# RULE: An assertion describes the INTENDED behavior, never the observed behavior — and a test fake more deterministic than the real dependency makes an entire class of bugs invisible

## Context

YNO-178, discovered while auditing the iOS-side image cache (2026-08-27). The avatars in the
feed's "friends attending" block come out of the database as **full public CDN URLs**, and
the hydration re-signed them as if they were R2 object keys. The produced URL pointed
to a non-existent object: **no friend avatar ever displayed in production**, on
the app's main screen, and since the URL changed on every request, no client cache
could work.

This bug lived through several PRs and several green suites. Two mechanisms
protected it, and neither is a missing-test oversight:

1. **A spec asserted it as the truth.**
   `feed-following.integration.spec.ts:130` contained
   `expect(friend.avatarUrl).toContain('https://fake/signed/')`.
   Someone had read the output, noticed a signature prefix, and carved it into an
   assertion. The fix made **this test go red** — that's how we knew it was guarding
   the defect.

2. **The shared fake was more deterministic than the real presigner.**
   `FakeStorage.getSignedDownloadUrl` returns `https://fake/signed/${key}` — a pure
   function of the key. The real presigner produces a **different signature on every call**.
   Under this fake, a read path that re-signs looks perfectly stable: the
   "cache-busting" half of the bug was **structurally invisible** to all the feed's
   specs, no matter how many there were.

## Mistake made

Having written an assertion by copying what the code produced, instead of stating what
the product requires. And having let a test double model a dependency **wiser than
reality**, with nothing flagging that the lost property (variability) was precisely
the one carrying the risk.

## Root cause

An assertion written from observed output no longer tests anything: it turns the
current behavior into a specification. It passes the day it's written — by construction —
and it will pass every day after, including the days when the behavior is wrong. Worse
than a missing test: a missing test leaves a visible hole, this one **manufactures
confidence**.

And a fake doesn't just replace a dependency: it **defines what the tests can see**. Any
property of the real component that the fake doesn't reproduce (variability, latency,
failure, ordering, expiry) becomes a blind spot shared by the **whole** suite. The fake
didn't lie about a value; it removed a dimension.

## Rule to apply

1. **An assertion states what the product requires, not what the code returned.** Before
   writing `expect(x).toBe(value)`, answer "why is this value the right one
   for the user?". If the only answer is "that's what it outputs," the assertion should
   not be written. NEVER paste an output you just observed into a test without
   having derived it from the need.
2. **Be wary of assertions that recognize a SHAPE rather than a value** —
   `toContain('https://fake/signed/')`, `toMatch(/^prefix/)`, `toBeTruthy()` on a URL.
   They pass for a whole family of values, including the wrong ones. When the
   expected data is known (a column seeded by the fixture), assert **equality with the
   source**, not resemblance to the output.
3. **A fix that turns an existing test red is a SIGNAL, never an annoyance.** Before
   adjusting the red test, ask: was this test guarding the bug? If so, rewriting it
   is part of the fix and must be **stated in the PR** — it's the strongest
   evidence that the defect was real and long-lived.
4. **A test double must preserve the properties of the real dependency that carry
   risk.** A presigner varies on every call: the fake must vary. A clock advances:
   the fake must advance. An API can fail: the fake must be able to fail. A deterministic fake
   where the real one isn't is a choice to justify, not a default.
5. **Don't modify a shared fake to test a special case**: other specs
   assert its exact behavior. **Inject a local double** (an optional parameter on the
   harness, like `bootstrapFeed({ storage })`) that reproduces the missing property. Contained diff,
   zero impact on the existing suite.
6. **When a fake turns out wiser than the real thing, flag it even after working around it**
   (`fix-process-rework-incoherences-preexistantes.md`): the blind spot remains open for any
   future read path. Here, `FakeStorage` still models the presigner as
   deterministic.
7. **Review corollary**: in a test diff, look for assertions that describe
   internal mechanics (a signature prefix, an id format, a key structure) rather
   than a user-facing fact. Each one is a potential defect being locked in.

## Example

- ❌ **Before (incorrect)**:
  ```ts
  // written by copying the output: locks the bug into the suite
  expect(friend.avatarUrl).toContain('https://fake/signed/');
  ```
  Under a fake that returns `https://fake/signed/${key}` for any key, this test stays green
  whether the URL is correct or double-signed — and the real presigner's variability, the only thing
  that would reveal the cache breakage, doesn't exist in the suite.
- ✅ **After (correct)**:
  ```ts
  // the seeded value is the authority: the served avatar matches the column, byte for byte
  expect(friend.avatarUrl).toBe(seededUser.avatarUrl);
  // and the property the real presigner would have broken is asserted explicitly
  expect(first.avatarUrl).toBe(second.avatarUrl); // two consecutive requests
  ```
  with a local double whose signature **varies** on every call, like the real presigner.
