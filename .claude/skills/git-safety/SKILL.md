---
name: git-safety
description: 'Use before any git command that writes history (commit, amend, rebase, reset, cherry-pick, push), before using git stash, and when working in a git worktree without node_modules.'
---

# git-safety

These rules were moved out of the always-loaded `.claude/rules/` to keep every session small. They are binding: a violated rule is a defect, not a preference. Apply all of them below.

---

<!-- source: .claude/rules/process/fix-execution-git-verifier-la-branche-avant-ecriture-d-historique.md -->

# RULE: Any git command that WRITES history must re-read the current branch in the SAME call — the branch from ten minutes ago is not the branch of now

## Context

After merging PR #131, I was rebasing `fix/user-search-excludes-self` onto `main`
to resolve a conflict on `.planning/STATE.md`. Clean rebase, gates rerun green.
What remained was to fix two commit references in the artifacts (the rebase had rewritten
`f3c53f7` → `170d043`) then amend the docs commit. I sent:

```sh
python3 - <<'PY'
... rewriting SUMMARY.md and STATE.md ...
PY
git add .planning && git commit -q --amend --no-edit
```

The python failed (`FileNotFoundError` on `SUMMARY.md`), and the `git commit --amend`
ran anyway. Worse: between my two commands, **another session had done
`git checkout main` then `git pull`** (merging PR #130). The `--amend` therefore rewrote
not my docs commit, but **the merge commit of PR #130 at the head of `main`**.

Actual damage: none in content (identical tree `4037849442…`, empty `git diff` between
the old and the new), nothing pushed, `origin/main` intact, my branch intact. But
local `main` had diverged from `origin/main` by one rewritten commit — a time bomb
for the session that was working on it.

## Mistake made

1. Having run `git commit --amend` — a **history rewrite** — without checking,
   in the same call, which branch `HEAD` was on.
2. Having chained a mutating git command behind a fallible python heredoc while
   believing the `&&` was protective: the `&&` only bound `git add` and `git commit`. The python
   and the following line are **two separate commands**; the failure of the first stops
   nothing. This is a **recurrence** of point 3 of
   `fix-raisonnement-ne-pas-halluciner-contenu-fichier.md` ("never batch a fallible call
   with a write"), transposed from `Write`/`rm` to git.
3. `--amend --no-edit` with **nothing staged** says nothing and misses nothing: it silently
   rewrites the head commit. No error signal alerted me; it was the following
   `git log` that showed the disaster.

## Root cause

Having treated the current branch as an **acquired state** instead of a volatile value.
In a repo where another session can do `checkout`/`pull` at any time (rule 6 of the
global CLAUDE.md), the branch I worked on three commands ago is not
a property of the world: it's a stale read. A history-rewriting command
applied to the wrong branch doesn't warn you — it succeeds.

## Rule to apply

1. **Any git command that writes history** — `commit`, `commit --amend`,
   `rebase`, `reset`, `cherry-pick`, `merge`, `push` — **must be preceded, in the SAME
   Bash call, by a read of the current branch**:
   `git branch --show-current` (or `git rev-parse --abbrev-ref HEAD`), and the action only proceeds
   if it matches the expected branch. Safe form:
   ```sh
   [ "$(git branch --show-current)" = "fix/my-branch" ] || { echo "WRONG BRANCH"; exit 1; }
   git commit --amend --no-edit
   ```
2. **Never chain a mutating git command behind a heredoc or a fallible script
   while relying on an `&&` placed further down.** The `&&` only protects what is
   to its left _within the same command_. A heredoc on its own line is a
   separate command: its failure prevents nothing. Split into two tool calls, read the result of
   the first, then run the second.
3. **Never run `--amend` with nothing staged.** If there's nothing to add, there's
   nothing to amend: the command can only rewrite a commit you didn't want
   to touch. Check `git status --short` first.
4. **When `git log` doesn't show what's expected, stop and read `git reflog`
   before any other command.** The reflog distinguishes in three lines what I did from what
   another session did (`checkout: moving from … to …`, `pull: Fast-forward`)
   — it's what allowed the incident to be assessed without breaking anything further.
5. **Push a branch without checking it out** when the working tree belongs to someone
   else: `git push origin my-branch:my-branch` works from any
   branch and doesn't yank the tree from anyone. A `checkout` in order to push is an unnecessary
   side effect.
6. **Fixing your own mess ≠ overwriting someone else's work.** Here, resetting local `main`
   to `origin/main` restores exactly what the other session had pulled — after having
   _proven_ the equivalence (`git rev-parse <ref>^{tree}` on both sides + empty `git diff`)
   and verified that no clean local commit lived on `main`. Without that proof, you
   ask.

## Example

- ❌ **Before (incorrect)**:
  ```sh
  python3 - <<'PY'
  ... rewriting files ...
  PY
  git add .planning && git commit -q --amend --no-edit
  ```
  → the python fails, the `--amend` runs anyway, on a branch that changed in the meantime
  because of another session: the merge commit of an already-merged PR gets rewritten.
- ✅ **After (correct)**: one call for the python, **read its exit code**; then a
  second call that starts by checking the branch and staging before amending.

## Recurrence (2026-08-21) — failed `cd`, `git merge` executed in another session's tree

Wanting to merge `origin/main` into `feat/party-memories` **without disturbing another
session**, I sent:

```sh
git worktree add "$WT" feat/party-memories
cd "$WT" && echo "worktree on: $(git rev-parse --abbrev-ref HEAD)"
git merge origin/main --no-edit
```

`worktree add` failed ("already used by worktree") because the other session had just
checked out that same branch in the main tree. Since the folder didn't exist, the
`cd` failed in turn — and the `git merge` on the **third line, a separate command**,
ran in the **main tree**, leaving the other session with a merge in
conflict that it hadn't asked for.

This is exactly point 2 of this rule, transposed from the heredoc to `cd`: the `&&`
only bound `cd` and `echo`. A mutation command on the next line is protected
by nothing.

Actual damage: none after `git merge --abort` (branch at `58be3db`, no tracked file
modified, both untracked files intact). But the other tree stayed in a
conflicted `MERGING` state in the meantime.

Reinforced rule:

7. **A `cd` is a fallible command just like a heredoc.** Never follow
   a `cd` with a mutating git command on a separate line. Either everything is in
   the same `&&` chain (`cd "$WT" && git merge …`), or use `git -C "$WT" merge …`
   which doesn't depend on any cwd — the form to systematically prefer.
8. **`git worktree add` can fail for a reason that has nothing to do with me** (the
   branch was just checked out elsewhere). Read its exit code **in a separate call**
   before chaining anything in the supposedly created worktree.
9. **Corollary of rule 6 of the global CLAUDE.md**: when another session is active
   on the tree, checking the branch isn't enough — state can change **between
   two of my commands**. Any mutating operation must either target an explicit path
   (`git -C`), or be preceded by a re-check within the same call.

## Recurrence (2026-09-08) — failed `git add` on a stale path, `git commit` ran anyway

While splitting the commits for PR #65, I sent in the same call:

```sh
git add apps/frontend/app/mock-data.ts apps/frontend/app/types.ts \
        apps/frontend/app/page.test.tsx apps/frontend/app/page.tsx
git commit -q -m "refactor(frontend): remove the mock application" …
```

The first three paths had already been removed by an earlier `git rm`: they
no longer existed on disk. `git add` therefore failed outright
(`fatal: pathspec … did not match any files`) and **added nothing** — not even the
fourth path, the new `page.tsx` that replaced the mockup.

The `git commit` on the next line ran anyway, and committed what was
lying around in the index (the `git rm` deletions, plus an unrelated `git mv`). The
delivered commit therefore removed the root route **without its replacement**: an
intermediate commit that doesn't compile, in a PR meant to be readable commit by commit.

This is **exactly point 2 of this rule**, transposed from the heredoc and the `cd` to
`git add`: `git add …` and `git commit …` on two lines are **two separate
commands**, and the failure of the first prevents nothing.

Aggravating: the output said `fatal:` **and** `exit: 0` in the same response — the exit code
displayed was that of `git commit`, not that of `git add`. Reading "exit: 0" without reading
the line above is the same trap as `PIPESTATUS`
(`fix-execution-zsh-pipestatus.md`).

Reinforced rule:

10. **`git add` is a fallible command.** Never follow it with a `git commit`
    in the same call. One call for the `add`, **read its exit code and its output**,
    then a second call for the `commit`.
11. **Before any commit, verify that the index contains what you think it does**:
    `[ -n "$(git diff --cached --name-only)" ]` is not enough — a non-empty index can
    contain the remains of a previous operation. Read the list
    (`git diff --cached --name-only`) and compare it against the intent.
12. **A `git add` on a path already removed by `git rm` fails**: the deletions
    are already in the index, there's nothing to add. Only list in a `git add` what
    still exists on disk.
13. **Repair**: `git add <what was missing>` in one call, read, then
    `git commit --amend --no-edit` in a second, after checking the branch and
    the index. As long as nothing has been pushed, the amend is the right answer.

---

<!-- source: .claude/rules/process/fix-execution-git-stash-pop-sans-push-effectif.md -->

# RULE: Never chain `git stash push <file>` and `git stash pop` — a push that saves nothing pops the PREVIOUS stash

## Context

After PR #108 was merged, I was resyncing local `main` onto `origin/main`. The
repo had a user modification on `.planning/APP-REVIEW-NOTES.md` from earlier
manipulations, so I reused the same sequence as earlier in the
session:

```sh
git stash push .planning/APP-REVIEW-NOTES.md
git reset --hard origin/main
git stash pop
```

Except that in the meantime this file had been **committed**. The `stash push` responded
"No local changes to save" and created **no entry**. The `stash pop` therefore popped
`stash@{0}`, a several-weeks-old stash from another branch
("scrapped T5 read-module reveal — reference only"), and produced three
`UU` conflicts in `party/participation` and `party.module.ts`, plus a
`src/modules/party/read/` tree resurrected from abandoned work.

## Mistake made

Treated `git stash pop` as the guaranteed inverse operation of the `git stash push` that
precedes it, whereas the two commands are linked by nothing: `pop` pops the top
of the stack, whatever its origin. On a repo that carries old stashes —
here three, one from May — this is a time bomb.

Aggravating factor: the sequence was in a single `&&` command, so the
`pop` ran without me reading the push's "No local changes to save".

## Root cause

Confusion between a global stack and a local clipboard. `git stash` is a **stack
shared by the entire repo**, not a slot tied to my operation. A `push` that
fails to stack anything doesn't leave the stack empty: it leaves it **as it was**, and the
following `pop` hits someone else's work — or my own, from weeks
earlier.

Second factor: `git stash push <path>` only considers **uncommitted**
modifications of the given path. A file committed in the meantime makes it silently
inoperative, and nothing in the output looks like an error.

## Rule to apply

1. **Never chain `stash push` and `stash pop` in a composite command.** Run
   the `push`, READ its output, and only pop if it actually created an entry.
2. **Prefer an explicit reference** when a pop is necessary:
   `git stash pop stash@{0}` protects nothing, but `git stash push -m "resync-<task>"`
   then `git stash list` to verify that the top entry actually carries THIS message, before
   popping, does protect.
3. **Prefer not stashing at all.** To resync a local branch onto its
   upstream while preserving uncommitted modifications, `git rebase origin/main` or
   `git merge --ff-only` fail cleanly instead of destroying; and if the only goal is
   to align `main`, `git fetch` + working from `origin/main` without checking out `main`
   avoids the question entirely.
4. **Check the stack before any pop on a repo you don't know inside out**:
   `git stash list`. This repo carried three dormant stashes; that's not an anomaly,
   it's the common case on a living project.
5. **After a `pop` in conflict**: `git reset --hard <ref>` cancels the pop, and Git
   **keeps the entry** ("The stash entry is kept in case you need it again") — so
   nothing is lost. But the **untracked** files restored by the stash survive the
   reset: identify them with
   `git stash show --include-untracked --name-only stash@{0}` and remove them one by one,
   never with a blind `git clean -fd` that would also sweep away work in progress.

## Example

- ❌ **Before (incorrect)**: `git stash push file.md && git reset --hard origin/main && git stash pop`
  → the push saves nothing (file already committed), the pop pops a May stash,
  three `UU` conflicts, and a deleted module reappears.
- ✅ **After (correct)**: `git stash push -m "resync" file.md` → read the output →
  `git stash list` to confirm that `stash@{0}` indeed carries "resync" → only then
  `git reset --hard origin/main` then `git stash pop`.

---

<!-- source: .claude/rules/process/fix-execution-worktree-node-modules-remonte-au-parent.md -->

# RULE: A worktree WITHOUT `node_modules` resolves imports from the PARENT repo — a green local gate proves nothing about an undeclared dependency

## Context

On the invitation links PR (#46), I added to an integration spec
`import request from 'supertest'` to check the HTTP transport. Locally,
from the worktree `.claude/worktrees/backend-invitation-links-26f570/`:
`bun run typecheck` → exit 0, `bun run lint` → 0 errors, the spec → 13/13 green.
I pushed announcing green gates.

CI failed immediately, on **two** jobs:

```
Typecheck : src/.../links.integration.spec.ts(10,21): error TS2307:
            Cannot find module 'supertest' or its corresponding type declarations.
Lint      : 25 errors (no-unsafe-call / no-unsafe-member-access / no-unsafe-assignment)
```

`supertest` **is not** in `package.json` (neither deps nor devDeps). It's only
lying around, undeclared, in the parent repo's `node_modules/`
— a leftover from a previous install.

## Mistake made

Having imported a package **not declared in `package.json`**, then having
claimed "green gates" on the strength of local gates that weren't measuring the same
thing as CI. I announced a verified result that wasn't.

Aggravating: the 25 lint errors were all _consequences_ of the unresolved
type. Locally, the type resolved (via the parent), so `lint` saw
nothing either. **A single missing import made TWO local gates lie at the
same time** — the apparent redundancy of the gates protects nothing when they
share the same broken module resolution.

## Root cause

The worktree does **not have its own `node_modules`**. Node/TypeScript resolution
walks up the tree until it finds the first `node_modules` — here that of the
main repo, which contains packages **installed but not declared**. CI,
on the other hand, starts from a clean checkout and runs `bun install --frozen-lockfile`: it
only sees what `package.json` declares.

In other words: in a worktree, **`node_modules` is an unversioned superset
of `package.json`**. Anything living in that gap passes locally and
breaks in CI. The lockfile is not an authority here either: `bun.lock` doesn't
list a package that stayed on disk after being removed from `package.json`.

## Rule to apply

1. **Before importing an external package in this repo, verify it's
   declared** — not that it's importable, not that it's in `node_modules`:
   ```
   node -e "const p=require('./package.json'); console.log(({...p.dependencies,...p.devDependencies})['<pkg>'] ?? 'NOT DECLARED')"
   ```
   `NOT DECLARED` ⇒ either add it explicitly (a decision to announce, not to
   slip into a feature PR), or do without it. Never "it compiles so
   it's fine".
2. **Never infer the presence of a dependency from an import that resolves.**
   In a worktree, that only proves the existence of a `node_modules` somewhere
   above. `package.json` is the sole authority.
3. **Beware stack docs**: `CLAUDE.md` listed `supertest ^7.2.2` in
   the tech stack even though it was no longer in `package.json`. Stack docs
   are not a manifest — check them against `package.json`.
4. **Prefer a solution without a new dependency** when the need is
   marginal. Here, the three transport assertions (status, headers, body) are
   done with native `fetch` against `app.listen(0)`: zero dependency, same proof.
   Adding a devDependency for three `expect`s is a decision for the repo
   owner, not a side effect of a feature PR.
5. **Reporting corollary**: don't announce "green gates" from a
   worktree when the diff introduces an external import, without having done
   point 1. If doubt remains, the true equivalence test is a clean checkout
   - `bun install --frozen-lockfile` + the CI scripts
     (`lint:check`, not `lint` which `--fix`es).

## Example

- ❌ **Before (incorrect)**: `import request from 'supertest'` → `bun run typecheck`
  exit 0 and `bun run lint` 0 errors in the worktree (resolved via the
  parent's `node_modules`) → push announced green → CI red on Typecheck **and**
  Lint (`TS2307` + 25 derived errors).
- ✅ **After (correct)**: check `package.json` → `supertest` NOT DECLARED →
  rewrite the three assertions using native `fetch` against `app.listen(0)`
  (`AddressInfo` from `net`, builtin) → no new external import → CI green,
  identical coverage (13/13).
