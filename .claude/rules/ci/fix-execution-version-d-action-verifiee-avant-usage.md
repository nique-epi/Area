---
paths:
  - '.github/workflows/**/*.{yml,yaml}'
---

# RULE: Any GitHub action reference (`uses: owner/repo@ref`) is verified against the action's repository BEFORE being written — never a version pulled from memory

## Context

PR #6 (first CI workflow). I wrote `aquasecurity/trivy-action@0.33.1` from memory.
actionlint and Prettier were green, I announced the workflow validated. On the first real
run, the job failed before its first step:
`Unable to resolve action aquasecurity/trivy-action@0.33.1, unable to find version 0.33.1`.
The action's tags now carry a `v` prefix (`v0.33.1`); the form without `v`
no longer exists.

## Mistake made

Having written an action version pulled from memory, without verifying that it existed, and
having treated actionlint as validation of that reference.

## Root cause

actionlint checks the syntax and inputs of known actions, **not the existence of
the remote tag**. No local gate resolves a `uses:`; only GitHub does, at run time. And
an action's tag scheme can change (re-tag, `v` prefix) after the date of what
I had in memory.

## Rule to apply

1. **Before writing a `uses: owner/repo@ref`, verify that the ref exists**:
   `gh api repos/<owner>/<repo>/git/ref/tags/<ref>` (or list
   `gh api repos/<owner>/<repo>/tags`). Take the latest real release.
2. **Third-party actions outside `actions/*`: pin by commit SHA** with the version in
   a comment (`@<sha> # v0.36.0`). A tag can move, a SHA cannot.
3. **Verify that the inputs used exist in that ref's `action.yml`**.
4. **Never announce a workflow "validated" on actionlint's word alone**: state that
   action resolution is only proven on the first run.

## Example

- ❌ **Before (incorrect)**: `uses: aquasecurity/trivy-action@0.33.1` (from memory) →
  actionlint green → GitHub run: `unable to find version 0.33.1`.
- ✅ **After (correct)**: `gh api repos/aquasecurity/trivy-action/tags` → `v0.36.0`
  → `uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25 # v0.36.0`.
