# RULE: A file I may not read is still mine to write when its content is known — never hand a mechanical edit back to the user

## Context

Rebasing the worker branch onto `main` hit conflicts in `apps/api/.env.example` twice. The user's
settings deny `Read(.env.*)`, so I could neither read the conflict nor the result. Each time I asked
the user to resolve it by hand. The second resolution kept two stale comment lines; I spotted it
from `git show --stat` counts and asked the user a third time. The user had already pasted the full
file in the chat. They answered that I should have been able to do it on my own.

## Mistake made

Treated "I may not read this file" as "I may not touch this file". The deny rule covers reading; it
does not forbid writing a file whose exact content I already have (the user's paste, the commit's
known intent). I turned a ten-second edit into three round trips with the user.

## Root cause

I stopped at the refusal instead of asking what content I actually needed to read. For a conflict
on a small config file whose two sides are known (main's block from the user's paste, the branch's
lines from the commit I wrote), nothing needs reading: the result can be written whole.

## Rule to apply

1. **When a read is denied, list what the edit needs to know.** If the final content is already
   known (pasted by the user, written by me in an earlier commit, given by the commit's intent),
   write the whole file from it with a quoted heredoc, then `git add`. Never bypass the deny rule
   to read it.
2. **Check the result with line counts only, never with a content diff** (a `git diff` or
   `git show` without `--stat` prints the denied file):
   - in a rebase, the replayed commit has one parent: compare `git diff --cached --stat <new base>`
     with the expected delta (here +2 against `origin/main`), and the replayed commit's
     `git show --stat` with the original commit's;
   - in a merge, compare `git diff --cached --stat` against `HEAD` and against `MERGE_HEAD`.
3. **Ask the user only for what I cannot know**: once for the content when nobody gave it. Never
   ask them to perform the edit itself.
4. **A count that does not match the intent is fixed, not reported back**: rewrite the file from
   the known content and count again.
5. A mechanical conflict is resolved alone in any case
   (`fix-process-resolve-mechanical-conflicts-escalate-big-ones.md`): a denied read changes how the
   result is checked, not who resolves it.

## Example

- ❌ **Before (incorrect)**: "`.env.example` is in conflict and I cannot read it: resolve it and run
  `git add`" — three times, with the full file already pasted in the chat.
- ✅ **After (correct)**: write the file from the pasted content with the two Redis lines, `git add`,
  `git diff --cached --stat origin/main` shows +2 as expected, fold it into the commit, continue.
