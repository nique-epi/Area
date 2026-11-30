# RULE: Never write a skip-ci marker in a commit message or PR text unless the commit must really skip CI — GitHub matches it anywhere, even inside a sentence that describes it

## Context

PR #37 added `.github/workflows/code-graph.yml`, which commits the rebuilt graph back to `main`
with `[skip ci]` in its message so the bot commit does not retrigger CI. To explain that, the PR's
commit body said: "It commits graph.json, graph.html and GRAPH_REPORT.md back to main with
[skip ci]; …".

The PR was squash-merged, and the commit body went into the merge commit on `main`. GitHub saw
`[skip ci]` in the message and skipped **every** `push` workflow for that commit: the new code-graph
workflow never ran, and neither did the regular CI on `main`. The user noticed that no graph files
appeared. The workflow had to be started by hand (`gh workflow run code-graph.yml --ref main`).

## Mistake made

Wrote a CI skip marker, as a quote, inside a commit body meant to describe the workflow. Nothing
failed: GitHub silently created zero runs, which looks the same as "the workflow is not set up".

## Root cause

GitHub does not parse intent. It skips `push` and `pull_request` workflows when the head commit
message contains any of `[skip ci]`, `[ci skip]`, `[no ci]`, `[skip actions]`, `[actions skip]`,
anywhere in the title or body, or ends with a `skip-checks: true` trailer. A squash merge copies the
PR's commits (or its description, depending on the repo setting) into the message on `main`, so text
written for a reviewer becomes an instruction to the CI.

## Rule to apply

1. **Never write a skip marker in brackets in a commit title, commit body, PR title or PR
   description** unless that commit must skip CI. To talk about it, write it without brackets:
   "the skip-ci marker", "a skip ci tag".
2. **Before committing or opening a PR that touches CI**, grep the message and description:
   `grep -niE '\[(skip ci|ci skip|no ci|skip actions|actions skip)\]|skip-checks: *true'`.
3. **After merging a PR, check that `main` got its runs**:
   `gh api "repos/<owner>/<repo>/actions/runs?head_sha=<merge sha>" -q .total_count`.
   Zero on a push to `main` means the runs were skipped or never triggered — read the merge commit
   message before suspecting the workflow.
4. Files can contain the marker (a workflow step that sets it, this rule): GitHub only reads commit
   messages.

## Example

- ❌ **Before (incorrect)**: commit body "It commits the graph back to main with [skip ci]" → squash
  merge → zero runs on `main`, graph never built.
- ✅ **After (correct)**: commit body "It commits the graph back to main with the skip-ci marker so
  the bot commit does not retrigger CI" → the merge commit triggers CI and the code-graph workflow.
