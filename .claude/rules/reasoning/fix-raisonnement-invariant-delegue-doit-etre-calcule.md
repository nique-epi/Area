# RULE: An invariant that a test is asked to assert must be CALCULATED before being written into a brief — never paraphrased from memory

## Context

A donut task on `reveal-zone.helper.ts` (branch `feat/reveal-gate`). Earlier in the
same session, I had analyzed the code **correctly** and written:

> "C = P + offset(cell(P)). Two pins P1, P2 in the SAME cell → same offset →
> C1 = P1 + o, C2 = P2 + o → C1 − C2 = P1 − P2 (tiny)."

Then, while writing the delegation brief for the planner/executor, I wrote the
opposite:

> "Rewrite it to test the real invariant : two DISTINCT pins that round to the same
> grid cell **must yield the same centre**."

This is false. The HMAC seed is indeed the cell, but the offset is applied to the
**exact point**, not to the cell center. The executor discovered it at RED
(`Expected: >= 199, Received: 155.9`), measured it, and asserted the real invariant.
Independent verification: same grid keys, offsets identical to within `0.000000` m,
**centers 13.31 m apart** → `identical centre? false`.

## Mistake made

Stated in a delegation brief, **as a fact for a test to assert**, a property of the
code that I had not recalculated — and that contradicted my own correct analysis made
earlier in the same conversation. The mistake was not caught by my own review but by
the agent's RED.

## Root cause

Lazy compression at the moment of delegating. "One place = one center" was the
_slogan_ I had been using since the start of the session (it comes from the
Airbnb/Strava pattern); when writing the brief I reused the slogan instead of the
code's actual mechanics ("one place = one shared **jitter vector**"). The slogan and
the code say two different things, and that gap was precisely what needed to be
tested. A correct upstream reasoning does not protect against a false downstream
paraphrase: the last formulation written is the one that gets executed.

## Rule to apply

1. **Any invariant a brief asks to ASSERT in a test must first be CALCULATED**
   (throwaway script, `bun run` against the real helper, REPL) — never derived from
   memory nor copied from an earlier reasoning step in the conversation. If I have
   someone write `expect(A).toEqual(B)`, I have executed A and B beforehand and I know
   their values.
2. **A design slogan is not a test spec.** "One place = one center," "the zone is
   stable," "it's idempotent" are summaries meant for a human. Before having them
   asserted, translate them into the exact mechanics of the code (which function, from
   which input, produces which output) and verify that the translation holds.
3. **If the brief cannot carry the calculated value, it must carry the order to
   calculate it**: "derive the invariant from the code and measure it before
   asserting," never "the invariant is X, assert X." An agent given a false invariant
   as settled fact will force it through instead of questioning it (here, it could have
   snapped the centers onto the grid — a mass re-randomization, exactly the damage the
   task was meant to avoid).
4. **Review corollary**: when an agent disputes an invariant from my brief, measure
   before deciding. Never reassert the brief by authority.
5. This rule complements `fix-raisonnement-ne-pas-halluciner-contenu-fichier.md`: that
   one covers "I didn't read the file"; this one covers "I read it, my analysis was
   correct, but I delegated a false paraphrase."

## Example

- ❌ **Before (incorrect)**: brief → "two distinct pins in the same grid cell must yield
  **the same centre** — rewrite the test to assert that." (false: the test fails at
  RED, and if forced through, it would have broken the security property.)
- ✅ **After (correct)**: first run `computeApproximateZone` on the two pins → observe
  `|offset diff| = 0.000000 m` but `centre distance = 13.31 m` → brief →
  "two pins from the same cell share the **jitter vector**; their centers diverge by
  exactly the pin delta. Assert both facts."
