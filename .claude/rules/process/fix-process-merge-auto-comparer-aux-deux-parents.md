# RULE: After a merge, `git status` proves nothing — compare the result with BOTH parents on every generated file

## Rule to apply

After any `git merge` / `git rebase`, **before committing**, on each **generated or accumulation**
file touched by the merge — localization catalogs, project/build files, lockfiles, state/progress
files, CHANGELOG — whether it was in conflict **or not**:

1. **Diff the result against both parents**, never `git status`:
   ```bash
   git diff --stat HEAD -- <file>          # vs our side
   git diff --stat MERGE_HEAD -- <file>    # vs theirs
   ```
   Anything that appears on **neither** side is a merge artifact.
2. **Re-run the file's own invariant.** For a localization catalog, the translation coverage check
   (in Yuno, the `en` coverage check of `localisation.md`) — it is what finally found the empty
   key, and it costs one second.
3. **List the auto-merged files** (`git diff --name-only HEAD MERGE_HEAD`) and treat them as to be
   re-read, not as safe. "Zero conflicts" does not mean "zero damage".
4. **Never present an empty `git status` during a merge as proof of integrity** — neither to
   yourself nor to the user.

## Example

- ❌ **Before (incorrect)**: merge → build → `git status --short Yuno/Localizable.xcstrings` empty → "the catalog is intact" → the `""` key goes into the merge commit.
- ✅ **After (correct)**: merge → `git diff --stat HEAD -- Yuno/Localizable.xcstrings` **and** `git diff --stat MERGE_HEAD -- …` → spot the entry that no parent has → remove it → re-run the `en` check → commit.
