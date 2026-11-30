# RULE: Never a `Co-Authored-By` trailer (nor Claude attribution) in commits

## Context

On several commits of this project, I systematically added a
`Co-Authored-By: Claude ...` trailer at the end of the message. The user never asked
for this and explicitly rejected it ("since when do you allow yourself to co-author
your commits").

## Mistake made

Added a `Co-Authored-By: Claude Opus ... <noreply@anthropic.com>` trailer to every
commit, by applying a default instruction, without taking the project's convention
into account.

## Root cause

Blind application of a default behavior ("end commit messages with
Co-Authored-By: Claude") over the project's conventions. The project's rules and the
user's explicit instructions always take precedence over this default.

## Rule to apply

1. **NEVER add a `Co-Authored-By` trailer in this project's commit messages.** More
   generally, no attribution / mention of Claude / of AI in commits (no
   `Co-Authored-By: Claude`, no "Generated with", no robot emoji).
2. A commit message stops at its useful content (Conventional Commits header + optional
   body), period. See the `commit-and-pr` skill for the format.
3. This rule takes precedence over any contrary default instruction.

## Example

- ❌ **Before (incorrect)**:
  ```
  ci(workflow): tag main builds as latest

  Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
  ```
- ✅ **After (correct)**:
  ```
  ci(workflow): tag main builds as latest
  ```
