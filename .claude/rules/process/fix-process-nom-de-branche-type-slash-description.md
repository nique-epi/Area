# RULE: Branch names are `<type>/<short-kebab-description>` — the Conventional Commits type, never the tracker's auto-generated name

## Context

For VEN-29 (sign-up rules), I created the branch from the name Linear suggests for the issue:
`yannisdeveloppeur/ven-29-post-authsign-upemail-inscription`. Other recent branches
(`ven-25-…`, `ven-28-…`, `ven-56-…`, `ven-111-…`) came from the same source. Older branches
follow a different, readable convention (`feat/api-profile-and-sports-schema`,
`chore/api-bruno-collection`, `ci/fix-workflow-permissions-and-node24`). The user asked for a
rule that fixes the convention: `feat/`, `fix/`, etc.

## Mistake made

Taking the branch name from the issue tracker's generated slug instead of the repo's own
convention. The result carries a username prefix, a ticket id and a long French title, tells
nothing about the kind of change, and does not match the commit types or the PR title.

## Root cause

The tracker hands over a ready-made branch name, so using it costs nothing and no rule said
otherwise. The repo's convention existed only as a habit visible in older branch names.

## Rule to apply

1. **Format: `<type>/<id>-<short-kebab-description>`** when the work has an issue (`<id>` = the
   issue number, as the README's "Conventions" section asks: `feat/<id>-<sujet>`), and
   `<type>/<short-kebab-description>` when it has none. Lowercase, words separated by `-`, no
   spaces, no accents, no trailing slash. Aim for 2 to 5 words after the id.
2. **`<type>` is one of the Conventional Commits types** allowed by `commitlint.config.ts`
   (see skill `commit-and-pr`): `feat`, `fix`, `docs`, `style`, `refactor`, `perf`,
   `test`, `build`, `ci`, `chore`, `revert`. Pick the type that matches the main effect of the
   branch, the same way as for the PR title.
3. **The description names the change, optionally prefixed by the scope** when that makes it
   clearer: `feat/12-api-sign-up-rules`, `fix/api-duplicate-session-rows`, `docs/context-refresh`.
4. **Never use the tracker's generated branch name** (Linear `gitBranchName`, `<user>/<ticket>-<title>`),
   and never a username prefix: only the issue number goes in the branch, the issue itself is
   also linked from the PR description (`Closes #<id>` in the PR template).
5. **No generic names** (`feat/stuff`, `fix/bug`, `chore/update`, `wip`) and no session-generated
   names (`cez/<hash>`) for a branch that will become a PR.
6. **Worktree folder = the description part**, per `fix-process-worktrees-inside-the-repo.md`:
   branch `feat/12-api-sign-up-rules` lives in `.claude/worktrees/12-api-sign-up-rules`.
7. **Renaming a branch that already has a PR** changes the PR's head and is an outward-facing
   operation: ask the user first. This rule applies to branches created from now on.

## Example

- ❌ **Before (incorrect)**: `yannisdeveloppeur/ven-29-post-authsign-upemail-inscription`
- ✅ **After (correct)**: `feat/12-api-sign-up-rules`, in `.claude/worktrees/12-api-sign-up-rules`,
  with `Closes #12` in the PR description.
