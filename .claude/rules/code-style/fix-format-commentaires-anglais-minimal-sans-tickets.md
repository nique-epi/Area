---
paths:
  - 'apps/api/**'
  - 'apps/web/**'
  - 'apps/mobile/**'
  - 'packages/**'
---

# RULE: Code comments — English only, minimal inside functions, ZERO reference to a ticket / task / user story

## Context

In the `participation` module, my code was cluttered with: comments in **French**
(inherited from the existing code), a **flood of inline comments** in function
bodies, and above all **references to planning artifacts** everywhere — `CR-02`,
`WR-06`, `PART-05`, `IN-01`, `Pitfall 6`, `Assumption A2`, `Success Criterion #4`,
`DECISION #3`, `WR-02`… — in comments AND in test names (`it('… (CR-02)')`).
The user ruled: « arrête les commentaires en français, le moins de commentaires
possible dans les fonctions, et aucune mention de user story / tâche / quoi que ce
soit » ("stop the French comments, as few comments as possible inside functions,
and no mention of a user story / task / anything like that").

## Mistake made

1. Code comments written in **French**.
2. **Over-commenting**: inline comments that paraphrase the code instead of letting
   it speak for itself (`// 1. Serialize concurrent joins`, `// Re-read the joiner's
row`, etc.).
3. **Leaking GSD/review artifacts into the code**: requirement IDs (`PART-0x`), plan
   IDs, review finding IDs (`CR-0x`, `WR-0x`, `IN-0x`), pitfall, assumption, decision
   numbers, "Success Criterion", task numbers — stuck into comments and test names.
   The code isn't the tracker: these references mean nothing to someone reading the
   code, age badly, and stink.

## Root cause

Copying planning context (PLAN.md, REVIEW.md, requirements) straight into comments,
and carrying over the legacy code's verbose, French style. Code should be
self-explanatory; the business "why" lives in the PR / the tracker, not in comments
stamped with internal IDs.

## Rule to apply

1. **All code comments in ENGLISH.** Zero French. (This applies specifically to
   comments INSIDE source code — `src/`, `test/`, `scripts/`, migrations — as
   opposed to prose documentation. Note that `.claude/rules/` themselves are also
   written in English as of the language pass on this rule corpus; see
   `errors-learning.md`.)
2. **As few comments as possible inside function bodies.** Default: none. An inline
   comment is only justified when the **why** is genuinely non-obvious (a subtle
   workaround, a constraint invisible in the code). Never a comment that describes
   _what_ the next line does — the code already says that. No numbered comments
   (`// 1.`, `// 2.`) narrating steps.
3. **NEVER reference a planning artifact in code** (comments, variable names, test
   names, messages): no requirement ID (`PART-0x`, `FEED-0x`, `PARTY-0x`, `MOD-0x`,
   `USER-0x`, `RANK-0x`…), no review finding (`CR-0x`, `WR-0x`, `IN-0x`), no
   `Pitfall N`, no `Assumption AX`, no `Decision #N` / `DECISION`, no
   `Success Criterion`, no plan / task / issue number. If an invariant deserves an
   explanation, explain it **in plain language**, without the ID.
4. **Test names** (`describe`/`it`): describe the **behavior** in plain English,
   with no ticket suffix. ✅ `it('lets a user who left re-join')` — ❌
   `it('… re-join (CR-02)')`.
5. **JSDoc**: only where it adds real value (a public API contract, a non-trivial
   repo method). Concise, English, no ticket ID. No JSDoc that just repeats the
   signature.

## Example

- ❌ **Before (incorrect)**:
  ```ts
  // Atomically enforce capacity and persist every member (requester + group)
  // as a reactivated accepted membership row under the party-row lock (CR-02 /
  // CR-03 / WR-05). Pour les soirées PUBLIC, on ajoute directement.
  // 1. Serialize concurrent joins to this party (CR-03).
  await manager.query(`SELECT 1 FROM "party" WHERE id = $1 FOR UPDATE`, [partyId]);
  ```
- ✅ **After (correct)**:
  ```ts
  // Lock the party row so concurrent joins can't overflow capacity.
  await manager.query(`SELECT 1 FROM "party" WHERE id = $1 FOR UPDATE`, [partyId]);
  ```
  (a single comment, in English, the non-obvious _why_ — the lock — with no ID at
  all).
