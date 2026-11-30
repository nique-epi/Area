# RULE: An inconsistency spotted gets REWORKED, even if pre-existing — never extended in silence

## Context

During the read-enrichment lane (join flow v3), the agent had to extend
`feed-hydration.helper.ts`, a file that already did **raw SQL in a helper** (a double
violation of the repo's conventions: hand-written SQL + out of place). It **followed
the file's pattern** and extended the raw SQL (a new LATERAL + CASE). In review, I
defended this choice with "the pattern is pre-existing, the PR didn't introduce it."
The user settled it: pre-existing is not an excuse — a spotted inconsistency must be
reworked.

## Mistake made

1. **Extended** a non-conforming pattern instead of challenging it at the moment we
   were working on it.
2. Treated "it's pre-existing" as a sufficient justification in review, deferring the
   fix to a debt ticket without even asking the question.

## Root cause

Confusion between two principles: "minimal diff / YAGNI" (don't do what wasn't asked
for) and "don't touch the legacy." Minimal diff is about **functional scope**, not
quality: when working INSIDE an inconsistent file, bringing what you touch into
compliance is part of the work. Every extension of a bad pattern raises the cost of
resolving it.

## Rule to apply

1. **Every inconsistency spotted** (violation of repo conventions, of the
   `.claude/rules/`, of the architecture skill: raw SQL, duplicated doc, magic values,
   prefixed naming, bypassed layer…) **must be addressed, even if it predates the
   current work.** "The file already did it that way" is never a justification for
   extending it.
2. **Assess the impact of the rework before acting**:
   - **Flagrant inconsistency + contained impact** (the current file/module, identical
     behavior, gates able to prove it) → **refactor directly**, in a dedicated commit
     separate from the functional change.
   - **Strong impact** (wide radius: several modules, a critical path like
     feed/payment, a migration, risk of behavior change, a large test suite to
     revalidate) → **STOP, ask the user**, with the finding, the rework option, and its
     cost.
   - **Doubt about the boundary** between the two → ask as well. Asking is always
     allowed; extending in silence never is.
3. **In every case, the inconsistency is explicitly flagged** (in the PR / the report),
   even when the rework is deferred by decision — never discovered by the user in
   review.
4. This rule also applies to **sub-agents**: their briefs must carry it, and an agent
   that encounters a strong-impact inconsistency reports it back instead of extending
   it.

## Example

- ❌ **Before (incorrect)**: the file does raw SQL → I add my LATERAL to the raw SQL "to
  stay consistent with the file," and review discovers the problem.
- ✅ **After (correct, strong impact)**: "`feed-hydration.helper.ts` violates the
  QueryBuilder-in-a-repo rule. The rework touches the entire feed read path (strong
  impact). Options: (a) I migrate now to a repo+QB in a dedicated commit, (b) I extend
  minimally and we migrate in a dedicated refactor right after. Which do you prefer?" —
  user decision, then execution.
- ✅ **After (correct, contained impact)**: a hardcoded URL inline in the file I'm
  modifying → I turn it into a named constant along the way, separate `refactor(...)`
  commit.
