---
name: commit-and-pr
description: 'Use when writing a commit message, committing, or opening/editing a pull request in AREA: Conventional Commits and valid scopes, commit body line length, PR written in English, PR opened as draft.'
---

# commit-and-pr

These rules were moved out of the always-loaded `.claude/rules/` to keep every session small. They are binding: a violated rule is a defect, not a preference. Apply all of them below.

---

<!-- source: .claude/rules/process/commit.md -->

# RULE: Strict Conventional Commits and valid scopes

## Objective

Every time the agent wants to create a commit, it must produce a message **strictly compliant** with Conventional Commits **and** use a **valid, precise scope justified by the files actually modified**.

This rule is **mandatory**. If the message does not respect this format, the agent **must not commit** until it has fixed the message.

## Mandatory format

The commit header must always respect exactly this format:

```text
<type>(<scope>): <description>
```

The `scope` is **always mandatory**: `commitlint.config.ts` sets `scope-empty: never`, the
`commit-msg` hook (husky) rejects a commit without one, and `repo-ci.yml` checks every commit
of a PR again. A change that is genuinely transverse to the entire repository takes the
`repo` scope (`chore(repo): initialize the repository`). The header is at most 100
characters (`header-max-length`).

Expected example:

```text
feat(auth): add email and password sign-up flow
```

## Allowed types

The allowed types must stay aligned with `commitlint.config.ts`:

- `feat`
- `fix`
- `docs`
- `style`
- `refactor`
- `perf`
- `test`
- `build`
- `ci`
- `chore`
- `revert`

The agent must not invent another type.

## Strict rules on the scope

The `scope` must respect **all** of the following constraints:

1. It is present as soon as the change fits within an application or a domain.
2. It is lowercase.
3. It is a short, stable name for a domain, module, technical layer, or area of the repo.
4. It corresponds to the main area actually modified.
5. It is neither vague nor generic.
6. It is not the name of a single isolated file, unless that file alone constitutes a
   recognized subsystem.

## Default valid scopes

This list is **derived from the repo's actual tree and its history**
(`git log`), not imported from elsewhere. It evolves with the code: a module that is born
brings its own scope.

**Applications** — the repo is a Bun + Turborepo workspace, so the application is a
legitimate scope when the change is transverse to it (`apps/api`, `apps/web`, `apps/mobile`,
`apps/docs`, as in `feat(api): scaffold the nestjs server`):

- `api`
- `web`
- `mobile`
- `docs` — the documentation site (`apps/docs`) and the files under `docs/`

**Business domains** (a module of `apps/api` such as `auth`, `areas`, `services`, a service
such as `github` or `discord`, a feature of the web or mobile client): only `health` exists
today; each module that is born brings its own scope.

**Repository** — `repo` for repository-wide setup (initial commit, root files).

**Technical layers and zones** (the history already uses `workspace`, `docker`,
`workflows`, `readme`, `repo`, `tooling`):

- `workspace` — root `package.json`, Bun workspace, Turborepo, `bun.lock`
- `docker` — Dockerfiles, `compose.yml`
- `workflows` — `.github/workflows/` (with type `ci`)
- `readme` — the root `README.md`
- `config`
- `deps`
- `test`
- `tooling` — agent tooling (`.claude/`, `CLAUDE.md`), husky hooks, commitlint, lint-staged, Biome, Prettier

A scope outside this list is allowed **only** if it is more precise,
genuinely anchored in the codebase, and designates an existing sub-domain. A
newly created module gives its name to the scope (`auth`, `user`…).

Forbidden examples:

- `misc`
- `stuff`
- `various`
- `update`
- `changes`
- `project`
- `tmp`
- `apps`

## How to choose the scope

Before each commit, the agent must determine the scope with this logic:

1. Identify the files actually included in the commit.
2. Find the smallest stable domain common to these files. A change that only
   touches one module takes the module's name, not the application's.
3. If several unrelated domains are mixed together, **do not force a broad scope**:
   split into several commits.
4. If the changes are transverse but target a clear technical system, use
   the most precise technical scope: `ci`, `build`, `config`, `deps`.
5. If no precise, defensible scope exists and the change genuinely concerns
   the entire repository, use `repo` rather than a fake scope (a scope is mandatory).

## Rules on the description

The description must respect these constraints:

1. Describe the main effect of the commit, not the full list of files.
2. Be short, concrete, readable, and result-oriented.
3. Not end with a period.
4. Not start in `Start Case`, `PascalCase`, or `UPPER CASE`.
5. Stay consistent with the chosen type.
6. Include the name of the task, phase, or ID if that context already exists, without inventing one.

Examples:

- `fix(api): prevent duplicate session rows`
- `refactor(auth): move the role check into a shared guard`
- `test(api): cover the health probe response shape`

## Breaking changes

For a breaking change, the agent can use `!` in the header, but must also add an explicit line:

```text
BREAKING CHANGE: <explanation>
```

Example:

```text
feat(auth)!: replace the bearer token with a session cookie

BREAKING CHANGE: clients no longer send Authorization: Bearer and must carry the session cookie instead
```

## Mandatory verification before commit

Just before committing, the agent must explicitly verify:

1. that the type is part of the allowed list;
2. that the scope is present;
3. that the scope actually matches the commit's files;
4. that the scope is neither vague nor artificial;
5. that the description respects the Conventional Commits style;
6. that the message stays compatible with `commitlint.config.ts`.

## Examples to follow

Correct:

```text
feat(auth): add role guard on administration routes
fix(api): prevent duplicate session rows on refresh
docs(api): clarify the local setup
build(deps): bump better-auth to fix cookie expiry
test(api): cover the redaction denylist on nested keys
```

Incorrect:

```text
fix(misc): stuff
Update auth system
chore(project): various changes
refactor(tmp): cleanup files
feat(apps): add stuff to the api
```

## Operational instruction

When the agent wants to commit, it must apply this rule as a blocking constraint:

- no commit without a scope as soon as the change fits within an identifiable area;
- no commit with a vague scope;
- no commit that mixes several domains without a clean split;
- no commit with a message that would not pass a strict Conventional Commits review.

When in doubt, the agent must first reorganize the changes or rephrase the message, and only then commit.

---

<!-- source: .claude/rules/process/fix-execution-commitlint-body-max-line-length.md -->

# RULE: Commit body — each line ≤ 200 characters (commitlint `body-max-line-length`)

## Context

While committing the profile feature (city/university + follower lists), I put
the commit body in **a single long line** via a `git commit -m "<body>"`.
The `commit-msg` hook (commitlint + husky) rejected the commit:
`body's lines must not be longer than 200 characters [body-max-line-length]`.

## Mistake made

Commit body containing a line longer than 200 characters → commit blocked by
husky/commitlint, forcing the commit to be redone.

## Root cause

The project's `commitlint.config.ts` applies the `body-max-line-length` rule (limit
200). A long `-m "..."` produces **a single unwrapped line** that exceeds the
limit. The constraint applies to the length of **each line** of the body, not the
whole body.

## Rule to apply

1. **Each line of a commit body must be ≤ 200 characters.** (The Conventional Commits
   header itself is subject to `header-max-length`, which is shorter.)
2. With `git commit -m`, **one `-m` per SENTENCE, never per paragraph.** Each
   `-m` becomes **one line** in the body: a paragraph of two or three
   short sentences can therefore exceed 200 characters even though each sentence, taken
   alone, is well under it. The paragraph is not the unit — the line is.
3. **Target ≤ 160 characters per `-m`**, not 200. The limit is a wall, not a
   target: at 190 you can't tell without counting, at 160 you can.
4. When in doubt, prefer short sentences / several `-m`.

## Example

- ❌ **Before (incorrect)**:
  `git commit -m "feat(x): ..." -m "<a sentence of ~210 characters ...>"` → rejected
  by `body-max-line-length`.
- ✅ **After (correct)**:
  `git commit -m "feat(x): ..." -m "<sentence 1 < 200>" -m "<sentence 2 < 200>"`.

## Related case: a `#<num>` in the body triggers FOOTER parsing (limit 100)

While committing the party migration (dropping `party_image`), one `-m` of the body contained
`(issue typeorm/typeorm#7814)`. commitlint rejected it:
`footer's lines must not be longer than 100 characters [footer-max-line-length]`.

Cause: the `#7814` token (issue reference) makes the conventional-commits parser
classify the line(s) concerned as **footer**, subject to `footer-max-line-length`
= **100** (and not 200 like the body). A perfectly valid body line (< 200)
thus falls under the stricter footer limit as soon as it contains a `#<number>`.

Rule: **do not put a `#<number>` reference in the body** of a commit unless you
keep the line ≤ 100. To cite an issue/PR without triggering the footer, write the
number **without `#`** (e.g. "a known TypeORM limitation", "TypeORM issue 7814"). A
genuinely intended footer (`BREAKING CHANGE:`, `Refs: #123`) must stay ≤ 100 per line.

## Recurrence (2026-09-01) — two rejections in the same session, because of the word "paragraph"

On the review seed PR, the `commit-msg` hook rejected **two** commits in a row,
both on `body-max-line-length`. Each time I had indeed split the body into
several `-m` — but **one `-m` per paragraph**, exactly as point 2 said
at the time. A paragraph of three 70-character sentences comes out to 217 characters on one
line: rejected.

The rule as it was written therefore didn't protect against this — it named the wrong
unit. "Each sentence clearly under 200 characters" is true and has no effect when
three of those sentences land on the same line. Fixed in points 2 and 3
above: the unit is the **sentence**, the target is **160**.

- ❌ **Before (incorrect)**: `-m "<sentence 1>. <sentence 2>. <sentence 3>."` → a line of
  217 characters → `husky - commit-msg script failed`.
- ✅ **After (correct)**: `-m "<sentence 1>." -m "<sentence 2>." -m "<sentence 3>."` → three
  lines, each under 160.

## Recurrence (2026-12-07) — the hook let a 270-character line through in a worktree

On the pull request of three corrective rules, a commit made in a worktree carried its whole body
in one `-m`, 270 characters long. The commit went through, exit 0: no hook ran. In a worktree
`git config core.hooksPath` answers `.husky/_`, a folder the install generates and git ignores,
so it exists in the main checkout only. `repo-ci.yml` refused the commit after the push, on
`body-max-line-length`.

Rule added: **the hook is not the check.** Before pushing a branch, run commitlint on its commits
from the main checkout, which has the dependencies, and read its exit code:
`bunx commitlint --from origin/main --to "$head" > "$out" 2>&1; echo "exit: $?"`, `head` holding
the SHA of the branch's last commit and `out` the path of a scratch file. It reads commits of
any worktree, since they share the repository.

- ❌ **Before (incorrect)**: `git commit -m "<title>" -m "<three sentences, 270 characters>"` in a
  worktree → exit 0 → push → Repo CI red.
- ✅ **After (correct)**: one `-m` per sentence, then commitlint run from the main checkout
  exits 0 before the push.

---

<!-- source: .claude/rules/process/fix-format-pull-requests-en-anglais.md -->

# RULE: A pull request is written in ENGLISH — title, description, comments. French stays the language of conversation and of project docs, never that of a repository artifact

## Context

PR #65 (dropping the French government identity, switching the product to CartePro).
I opened it with a title and description **in French**:

> `feat(frontend): retirer l'identité de l'État et passer le produit à la charte CartePro`
>
> ## Pourquoi
>
> Deux courriers du cabinet, reçus aujourd'hui, portent sur ce que l'application
> montre à l'écran…

The repository itself is entirely in English: the commit messages
(`feat(frontend): replace the state design system with the product identity`), the
code comments, the test names, the Swagger docs. The PR description was therefore
the only repository artifact speaking a different language than the commits it was
meant to summarize. Nolan corrected me: « met la pr en anglais » ("put the PR in
English").

## Mistake made

Having written a **repository** artifact in the language of the **conversation**. A
PR isn't a reply addressed to Nolan: it's a versioned document, read by the team,
cited in a review, archived next to English commits it's supposed to summarize.

Aggravating factor: in the same session, I had written all five commit messages in
English — so I had the right convention in mind, and abandoned it the moment I moved
to a longer deliverable. It was the length of the text that tipped me back into the
language I was reasoning in with the user.

## Root cause

Confusion between **recipient** and **medium**. Nolan writes in French, I reply to
him in French, and a PR "addresses" him — so I followed the recipient. But the
language of an artifact is decided by the **medium**: what lives in the repository
speaks the repository's language, whatever language it was requested in.

## Rule to apply

1. **Every pull request is written in English**: the title, the entire description,
   section headers, tables, lists, and **every comment I post on the PR** (review,
   reply to a review, follow-up message). No mixing languages within one document.
2. **The title follows Conventional Commits, like the commits** (cf. `commit.md`):
   same type, same scope, same description style — in English.
3. **French remains the language** of the conversation with Nolan, of `.planning/`,
   runbooks, the README, and project docs. This rule doesn't touch those — it's
   about PRs. (As of the language pass on this rule corpus, `.claude/rules/` itself
   is now written in English too — see `errors-learning.md`.)
4. **A quote from a French source is never silently translated.** A letter from the
   cabinet, a requirement from the spec, an interface label: either quote it verbatim
   in French between quotation marks, or translate it **while saying so**.
   ⚠️ A **wording mandated by the client** (here « Démonstrateur technique, ne
   constitue pas un service public en exploitation. ») is **never** translated:
   translating it in a PR would suggest the code carries the translated version.
5. **Proper nouns and identifiers are never translated**: people's names, ministry
   names, file names, branch names, variable names, spec references
   (`JEB/DNI/2026-002`).
6. **Reread corollary**: before opening or editing a PR, reread the title and the
   first section. If they're in French while the commits they summarize are in
   English, the PR isn't ready.

## Example

- ❌ **Before (incorrect)**:
  ```
  feat(frontend): retirer l'identité de l'État et passer le produit à la charte CartePro

  ## Pourquoi
  Deux courriers du cabinet, reçus aujourd'hui, portent sur ce que l'application
  montre à l'écran…
  ```
- ✅ **After (correct)**:
  ```
  feat(frontend): drop the state design system and rename the product to CartePro

  ## Why
  Two letters from the cabinet, both received on 7 September, bear on what the
  application puts on screen…
  ```

---

<!-- source: .claude/rules/process/fix-process-pr-en-draft-jusqu-a-validation.md -->

# RULE: A PR opens as DRAFT and only moves to "ready" once the work is validated — a pipeline costs money, and a ready PR pays that cost again on every push

## Context

Incident observed on another repo by the same author, whose numbers are not those of
this project but whose mechanism is: an organization on the **free GitHub Actions
plan** has a monthly minutes allotment. A single repo consumed it **entirely within a
month**. When it runs out, a hosted job fails before its first step, with no log at
all: it looks like a broken workflow and it isn't one.

What emptied it was not the merge CI, it was the iteration CI: **9 full pipelines in a
single day** of work — opening a PR, fixes, force-push after squash, merges. At ~10
runner-minutes per pipeline and at that pace, a month's allotment is gone in about
twenty working days.

This repo runs **five jobs per push on a PR** (`format:check`, `lint:check`,
`typecheck`, `test`, `build` — `.github/workflows/ci.yml`). A PR opened ready and
iterated on while ready replays them in full on every fix.

## Mistake made

Opened every PR directly **ready for review**, then pushed to it as work progressed:
every fix, every reformat, every force-push from a squash re-triggered the whole
pipeline. The cost shows up nowhere in my own work — it shows up on the bill, a month
later, as a CI that refuses to start.

## Root cause

The global CLAUDE.md says "**open a PR as soon as the feature is ready** — open the
Pull Request without waiting." I read "ready" as "the branch has commits," so the PR
was born ready and **stayed** ready throughout iteration.

The two requirements aren't in conflict once you separate **the moment** of opening
from **the state** of the PR: the PR does open right away — it's visible, linkable,
commentable — but as a draft. What changes is its state, not its date.

Second factor, not to be glossed over: **draft status does NOT skip Actions on its
own.** A draft PR triggers `pull_request` exactly like any other. What actually saves
money is a guard in the workflow; without it, opening as draft costs nothing less, it
just looks like it does.

## Rule to apply

1. **Every PR opens as a draft**: `gh pr create --draft …`. No exception, including for
   a one-line change.
2. **It moves to "ready" (`gh pr ready <n>`) only when the work is finished AND
   validated locally** — typecheck, `lint:check`, `format:check`, unit, integration, all
   green, output read. Marking a PR ready means requesting the pipeline: request it
   only once.
3. **Opening stays immediate.** Rule 3 of the global CLAUDE.md is respected: the PR
   exists as soon as the branch exists. We don't defer the opening, we defer the CI
   request.
4. **Never assume draft = free.** Verify that the workflow carries the guard
   (`if: github.event_name != 'pull_request' || !github.event.pull_request.draft` on
   the root jobs, and `ready_for_review` in `types:`). On a repo that lacks it, opening
   as draft changes nothing about the cost, and that must be said rather than assumed.
5. **Batch fixes together.** On a PR already ready, every push is a full pipeline.
   Accumulate fixes locally, run the gates once, push once.
6. **Announce the state in the response**: "PR #N opened as draft" then "moved to ready
   after green gates." The user must know whether CI was requested or not.

## Example

- ❌ **Before (incorrect)**: `gh pr create …` → the PR is born ready, the pipeline
  starts; three fixes follow, three pushes, three pipelines; a squash via
  `--force-with-lease`, a fourth one. Four pipelines for one feature.
- ✅ **After (correct)**: `gh pr create --draft …` → no pipeline. Fixes and the squash
  happen as draft, for free. Gates run locally, green, read. Then
  `gh pr ready <n>` → **one** pipeline, on the final state.
