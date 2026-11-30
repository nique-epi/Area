# RULE: Uncommitted WIP of unknown origin is attributed to no one — ask whose it is before recording it or planning around it

## Rule to apply

1. **Facing uncommitted WIP that the session did not produce, attribute it to no one.** Stopping
   for concurrent sessions includes the question: "this WIP on `<files>` is yours, or is it a
   leftover from a session?". Nothing is recorded and nothing is planned around it before the
   answer.
2. **In a state/progress file, a plan or a PR, write what is observed, never an assumed owner**:
   "uncommitted WIP on such files, unknown origin, mtime `<date>`". A name only goes in if the
   person said so.
3. **Gather the clues before asking**, to ask a useful question: `stat` of the mtimes (identical to
   the second = written by a tool), state of the branch supposed to carry the work
   (`git log origin/main..<branch>` empty = no one ever committed), the date compared with the
   sessions recorded in the state/progress file.
4. **An attribution read in a state file or in a plan is a lead.** If it conditions the scope
   (excluding a line, waiting for someone), get it confirmed before building on it.

## Example

- ❌ **Before (incorrect)**: three modified uncommitted files in the checkout → "the user is carrying it themselves" written in `STATE.md` and in the plan → the next session excludes the line from wave 0 and talks about "your WIP".
- ✅ **After (correct)**: `stat` → same second on the three files, branch with no commit → "there is uncommitted WIP on `CountdownCard.kt` and the `strings.xml` files, dated Sept. 8, it is not mine: is it yours or a leftover from a session?" → record the answer, then scope.
