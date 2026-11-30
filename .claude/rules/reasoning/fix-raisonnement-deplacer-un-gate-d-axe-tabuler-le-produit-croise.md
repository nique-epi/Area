# RULE: Moving a gate from one axis to another requires tabulating the cross product — otherwise you only see what you tighten, never what you loosen

## Rule to apply

As soon as a condition **changes axis**, an **axis is added** (environment, platform, role,
deployment tier), or an `if` gains a term:

1. **Write the table of the cross product, before / after, one row per combination** — in the
   answer to the user and in the PR description. Four rows cost thirty seconds.
2. **Read the table in both directions.** Moving an axis almost always produces a tightening *and*
   a loosening; you only spot the first one spontaneously, because it is the one you were aiming at.
3. **For each loosened cell, name the concrete failure mode** — who runs that build, on which
   machine, and what the end user sees. "It's just dev" is not an answer: a dev-flavored release
   build can still reach real users (in Yuno, `Release-Dev` went to TestFlight).
4. **A default or a fallback made reachable by a loosening is removed**, not documented. A
   fallback path that produces the same silence as a failure is worse than no fallback (cf.
   `fix-process-chaine-tierce-preuve-par-envoi-reel.md`, point 3).

## Example

- ❌ **Before (incorrect)**: `if !Env.isDebug` → `if environment == .prod`, announced as "the strict contract now follows the environment, not the build mode". True, and silent on the two cells that switch sides.
- ✅ **After (correct)**: the table laid out before delivering —

  | | before (`!isDebug`) | after (`== .prod`) |
  |---|---|---|
  | Debug-Dev | tolerated | tolerated |
  | Release-Dev | **required** | **tolerated** ← loosened, to handle |
  | Debug-Prod | tolerated | **required** ← tightened |
  | Release-Prod | required | required |

  — the loosened cell jumps out, and the fallback it makes reachable is removed in the same move.
