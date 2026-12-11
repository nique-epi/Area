---
name: code-review
description: 'Use when reviewing code, a diff, a branch or a pull request in AREA, or when asked for a code review. Gives the criteria, severities and the launch procedure.'
---

# code-review

These rules were moved out of the always-loaded `.claude/rules/` to keep every session small. They are binding: a violated rule is a defect, not a preference. Apply all of them below.

---

<!-- source: .claude/rules/process/code-review.md -->

# RULE: Code review — criteria, severities, and launch procedure

## Objective

When the user requests a **review** ("run a review", "review this PR",
"get this reviewed"), the agent applies **this rule in full**. It defines what
we look for, how we classify it, what we're allowed to report, and how the
review is delegated.

A review that doesn't follow this rule isn't a review: it's a reading.

---

## 1. Launch procedure

1. **Delegate to the `code-reviewer` subagent** (`.claude/agents/code-reviewer.md`: Sonnet,
   read-only, this skill preloaded), never do the review yourself in the main context.
   Reason: the review must be done by a reader who did NOT write the code and does not have
   the bias of intent.
   - **When**: as soon as a feature is finished (commits done, gates green), before announcing
     it ready, pushing the branch or opening its PR. The project hooks enforce it
     (`.claude/settings.json`, `.claude/hooks/review-gate.ts`): the end of a turn that leaves
     committed, unreviewed work on a feature branch asks once (per HEAD) for the review, and
     `git push` / `gh pr create` of a feature branch are refused while its HEAD has no recorded
     review or a `NO-GO`. A new commit after the review needs a new review, and a commit and a
     publish chained in one command are refused. Pushes of `main`, of tags and deletions are
     not gated.
   - **Deep review**: for a large or cross-app branch, the user can run the
     `/feature-review` workflow (`.claude/workflows/feature-review.js`): one reviewer per
     touched app, two skeptics per finding, then a `code-reviewer` report that records the verdict.
2. **The agent's brief must contain**, explicitly:
   - the **repository path** (the worktree when there is one) and the **branch**;
   - the **exact diff** to review (`git diff <base>...HEAD` command or the list of files);
   - the **functional context** (what the PR is supposed to do, and why);
   - the **path to this rule** + the `.claude/rules/` relevant to the diff;
   - the **gates already passed** (typecheck / lint / test / build) with their actual output;
   - the explicit instruction to **verify each finding in the code before reporting it**.
3. **Never give the agent an invariant "to assert" that we haven't measured ourselves**
   (cf. `reasoning/fix-raisonnement-invariant-delegue-doit-etre-calcule.md`). We ask it to
   derive and measure, not to confirm a hypothesis.
4. **Several agents in parallel** if the diff covers disjoint domains (e.g. one for
   the data/migrations layer, one for security, one for tests). A single agent
   for a coherent diff.
5. The report goes back to the user **with the findings, not with a summary of the diff**.

---

## 2. Severities (mandatory taxonomy)

Every finding carries **exactly one** severity:

| Severity     | Definition                                           | Examples                                                                                                        |
| ------------ | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Critical** | Vulnerability, data loss, crash, state corruption    | IDOR, SQL injection, hardcoded secret, unwanted destructive migration, race that corrupts a counter             |
| **Warning**  | Bug, performance regression, structural anti-pattern | Off-by-one, N+1, security gate placed in the controller instead of the service, violation of a `.claude/rules/` |
| **Info**     | Style, readability, minor suggestion                 | Improvable naming, superfluous comment, possible simplification                                                 |

**Sorting rule**: when in doubt between two levels, take **the lower one**. A
`Critical` that isn't one destroys trust in all the others.

---

## 3. What we look for — generic dimensions

In this order of importance (adapted from Google eng-practices):

1. **Design** — do the interactions between the pieces make sense? Is the code in
   the right place (right module, right layer)? Is this the right time to add it?
2. **Functionality** — does the code do what the author intended? Is this behavior
   good for the end user? Edge cases, concurrency, unhandled errors.
3. **Complexity** — can it be made simpler? Will another dev understand it quickly?
   **Over-engineering** = a finding: code that solves a speculative future problem
   rather than the current need.
4. **Tests** — do tests exist, and **would they really fail** if the code broke?
   Useful and simple assertions? Coverage of edge cases, not just the happy path.
   Three traps to actively look for (`fix-process-test-vert-qui-verrouille-un-defaut-et-fake-trop-deterministe.md`):
   an assertion that describes the **observed output** or an **internal shape** (signature
   prefix, key structure) instead of a user-facing fact — it locks in the defect;
   a **symmetric** assertion that a regression in either direction would leave
   green; and an assertion carried by a path that can **structurally** never
   carry the tested value. Also check that **fakes** preserve the risky properties
   of the real thing (variability, failure, clock advancing): a double that is wiser than the
   dependency makes an entire class of bugs invisible to the whole suite.
5. **Naming** — do the names say what the thing is? (cf.
   `fix-format-naming-donnees-pas-processus.md`)
6. **Comments** — do they explain the non-obvious _why_, not the _what_?
7. **Style / consistency** — consistent with the repo's style and neighboring conventions.
8. **Documentation** — README, `.context/context.md` updated if behavior changes.
9. **Every line** — the diff is read in full. If a line isn't understood, we
   say so instead of skimming past it.
10. **Context** — read around the diff. Does the change improve or degrade the
    overall health of the code?
11. **Reusability** — does the diff invent a shape, a helper, or a route whose
    equivalent already exists? Look before concluding: a batch hydration endpoint, a
    shared admission predicate, a grouped resolution method. A concept that
    acquires a second form is a finding, even if both forms are correct —
    that's how a system ends up with five ways to name a person.
12. **Read cost** — for every read path touched: how many queries as a
    function of N? Is there an `await` per line? A re-read of what a join already
    holds? Two paths serving the same data at very different costs?
13. **What the client will have to invent** — a payload that omits what the server
    holds (first name, follow edge, an author's identity, a counter) forces the client to
    synthesize it, and it synthesizes it wrong. Read the client's DTOs when they are
    accessible: a decoded field that nothing fills, a `?? false`, a literal
    fallback, a `.split()` on a username — each is the trace of a field missing on the
    server side.

---

## 4. What we look for — security (systematic)

- **IDOR / authorization**: is every read and write scoped to the actor? Do a
  "not found" and a "not yours" return the **same** message?
- **Injection**: is every user input that reaches a query **parameterized**?
- **Secrets**: no hardcoded key, token, or service URL (cf.
  `fix-architecture-urls-et-valeurs-magiques-en-constantes.md`).
- **Input validation**: DTO + `class-validator` on all incoming data; bounds on
  sizes, lists, pagination.
- **Data leakage**: does the response DTO expose a field it shouldn't
  (`@Exclude`, exact address, PII in logs)?
- **Public routes**: is every `@Public()` justified?
- **Personal data**: does every nominative collection have a bounded retention and an
  identified legal basis?

---

## 5. What we look for — gates specific to this repo

**Violating one of these rules = `Warning` minimum, `Critical` if the impact is in production.**

This table is derived from the actual repo (AREA: Bun + Turborepo workspace, `apps/api` NestJS, `apps/web` Next.js static export, `apps/mobile` Expo, `compose.yml`) and the `.claude/rules/` present. It gets updated when the repo changes, never by copying from another project.

### Shape of the repo and the diff

| Gate                                                                                                    | Source rule                                                                           |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Conventional Commits with a valid scope; **no `Co-Authored-By` trailer** nor AI mention                 | skill `commit-and-pr`, `process/fix-process-pas-de-co-author-commit.md`               |
| Comments **in English**, minimal in functions, **zero reference to a ticket / US / plan**               | `code-style/fix-format-commentaires-anglais-minimal-sans-tickets.md`                  |
| Test names = behavior, no ticket suffix                                                                 | idem                                                                                  |
| Base URLs, magic numbers, and magic strings as named constants, never inline                            | `code-style/fix-architecture-urls-et-valeurs-magiques-en-constantes.md`               |
| Artifacts named after the **data**, never after a process                                               | `api/fix-format-naming-donnees-pas-processus.md`                                      |
| Every imported external dependency is **declared in the manifest of the project that imports it**       | skill `git-safety` (worktree resolving from the parent repo)                          |
| A pre-existing inconsistency **touched** by the diff is handled or flagged, never silently extended     | `process/fix-process-rework-incoherences-preexistantes.md`                            |
| A test describes the intended behavior, not the observed behavior                                       | `testing/fix-process-test-vert-qui-verrouille-un-defaut-et-fake-trop-deterministe.md` |

### API (`apps/api`)

| Gate                                                                                                   | Source rule                                                                 |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| The shape of a payload follows the **access rule** of what it carries, not the screen that consumes it | `api/fix-architecture-forme-payload-regle-acces-pas-ecran.md`               |
| Widening a projection = re-auditing the guard of **all** routes it serves                              | `api/fix-architecture-elargir-une-projection-reaudite-toutes-ses-routes.md` |
| The shape of an input is never deduced from a single prior endpoint                                    | `api/fix-raisonnement-forme-input-endpoint-deduite-dun-seul-precedent.md`   |
| An answer that depends on an account's state is only given after the caller's credential is checked  | `api/fix-security-unverified-input-must-not-pick-the-answer.md`             |
| Every route follows the REST conventions (nouns, verbs, status codes); deviations are written down     | `api/fix-architecture-routes-rest-conventions.md`                           |
| Every added/changed/deleted route has its `.bru` file updated in `apps/api/bruno/`, with a `tests` block | `api/bruno-api-tests.md`                                                    |
| Every route and DTO is documented with `@nestjs/swagger` decorators, in the same change                | `api/swagger-api-docs.md`                                                   |

### Clients (`apps/web`, `apps/mobile`)

| Gate                                                                                      | Source rule                                                            |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| No business logic in a client: it displays and forwards, the API decides                  | `reasoning/fix-raisonnement-verifier-la-repartition-client-backend.md` |
| The web stays a pure client: no route handler (`src/app/**/route.ts`), no `"use server"` | `apps/web/scripts/check-client-only.ts` (run by `bun run lint`)        |
| Mobile code follows the feature-first layout; `src/app/` holds routes only                | `mobile/fix-architecture-mobile-feature-first.md`                      |
| UI copy starts with a capital letter                                                      | `ui/fix-format-copy-ui-majuscule-initiale.md`                          |

### Verification gates

| Gate                                                                                         | Source                     |
| -------------------------------------------------------------------------------------------- | -------------------------- |
| `bun run check` green (lint, typecheck, test, test:integration, test:e2e, build of every app), with real output | `package.json`, `turbo.json` |
| `bunx biome ci .` green (format and lint of the repo outside `apps/api` and `.claude/`)               | `biome.json`, `repo-ci.yml`  |
| `docker compose build` green when a Dockerfile or `compose.yml` changes                               | `compose.yml`                |
| The `commit-msg` (commitlint) and `pre-commit` (lint-staged) hooks are never bypassed (`--no-verify`) | `.husky/`                    |

## 6. Reporting rules (anti false-positives)

These rules take precedence over exhaustiveness. A noisy report doesn't get read.

1. **Every finding is verified in the code before being written.** We cite `file:line`.
   A finding without an exact location is not reported.
2. **Every finding carries a concrete breakage scenario**: inputs / state → wrong output or
   crash. If we can't write it, the finding isn't mature — downgrade it to
   `Info` or drop it.
3. **No finding on code untouched by the diff**, unless the diff worsens it or
   depends on it directly (then it's a context finding, to be announced as such).
4. **No rewording of personal preference as a defect.** If it's a matter of taste, it's
   `Info` and prefixed `Nit:`.
5. **Never claim a gate result that hasn't been run.** "Tests pass"
   requires the actual output (cf. `shell/fix-execution-zsh-pipestatus.md` for reading exit
   codes).
6. **Explicitly flag what couldn't be verified** rather than letting the reader believe
   in full coverage.

---

## 7. Output format

```markdown
## Verdict

<GO | GO-with-changes | NO-GO> — <one sentence>

## Critical (n)

### <short title>

- **Where**: `path/file.ts:42`
- **Defect**: <one sentence>
- **Breakage**: <inputs/state → consequence>
- **Fix**: <the direction, not an essay>

## Warning (n)

<same structure>

## Info (n)

<short list, one line each>

## Not verified

<what could not be verified, and why>

Reviewed-Head: <full SHA of the reviewed HEAD>
```

The `Reviewed-Head` line and the `## Verdict` line are read by the project hooks to record the
review: keep them exactly in this form.

**Verdict**: `NO-GO` only if there is at least one `Critical`.
`GO-with-changes` if `Warning`s must be addressed before merge.

---

## Example

- ❌ **Before (incorrect)**: "I reread the PR, looks clean to me, a few style
  remarks" — no severity, no location, no scenario, review done in the
  main context by the person who wrote the code.
- ✅ **After (correct)**: `code-reviewer` subagent briefed with the diff + this rule + the real gates →
  structured report, `Warning` on `session.repo.ts:41` ("the session list is
  projected via `getRawMany()`, which `ClassSerializerInterceptor` doesn't filter → the
  `@Exclude()` set on the token is inoperative and the token goes to the client"), explicit
  breakage scenario, verdict `GO-with-changes`.
