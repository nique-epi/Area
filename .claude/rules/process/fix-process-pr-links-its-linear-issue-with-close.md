# RULE: A pull request links its Linear issue with `Close: <ID>` — never a bare `Linear: <ID>`

## Context

PR #24 (worker image, ARE-37) was opened with `Linear: ARE-37` under the summary. The user
corrected it to `Close: ARE-37`.

## Mistake made

Wrote the issue reference as a plain label. The template's `Closes #` line is for GitHub issues;
the team tracks work in Linear and links it with a closing keyword.

## Root cause

The tracker is Linear, not GitHub Issues, so the template line did not fit, and I replaced it with
a label of my own instead of asking which form the team uses.

## Rule to apply

1. **Every PR that carries a Linear issue writes `Close: <ID>` in its description**, under the
   Summary, in place of the template's `Closes #` line: `Close: ARE-37`.
2. **One line per issue** when a PR closes several: `Close: ARE-37` then `Close: ARE-40`.
3. **An issue the PR only mentions** (a follow-up, a blocker) is named in prose, never after
   `Close:`.

## Example

- ❌ **Before (incorrect)**: `Linear: ARE-37`
- ✅ **After (correct)**: `Close: ARE-37`
