# RULE: In zsh, `$VAR:path` triggers expansion MODIFIERS (`:s`, `:h`, `:t`…) — never concatenate a git `rev:path` via an unprotected variable

## Context

While inspecting files from another revision (`git show <rev>:<path>`), I did:

```sh
MAIN=$(git rev-parse origin/main)
git show $MAIN:src/modules/party/engagement/like/entities/like.entity.ts
```

Result: instead of the file's content, `git show` displayed **the commit itself**
(header + CI diff), and the following call produced a mangled path
(`…f3eence/entities/…`) with `fatal: ambiguous argument`.

## Mistake made

Concatenated `$MAIN:path` in zsh. The output was silently wrong: the first call
"worked" (exit 0) while showing SOMETHING ENTIRELY DIFFERENT from the requested file —
exactly the kind of output one risks reading as if it were the correct content.

## Root cause

In **zsh**, `$VAR:xxx` applies **expansion modifiers** inherited from history
expansion: `:h` (head), `:t` (tail), `:r`, `:e`, `:s/x/y/` (substitution), `:l`, `:u`…
`$MAIN:src/modules/party/…` is therefore read as `${MAIN}` followed by the `:s`
modifier with `/modules/party/…` as substitution arguments — not as the string
`<sha>:src/modules/…`. Depending on the rest of the path, the substitution either
fails silently (leaving the bare sha → `git show <sha>` = the commit) or eats part of
the path. Bash does not have this behavior — it's a bash→zsh porting trap, like
`PIPESTATUS` and word-splitting already documented.

## Rule to apply

1. **Never write a bare `$VAR:something` in zsh.** For a git `rev:path` spec, use
   the direct literal: `git show "origin/main:src/…/file.ts"` (safe form, already used
   elsewhere in the project), or protect the expansion: `git show "${MAIN}:src/…"` is
   **NOT** sufficient (modifiers also apply inside quotes) → prefer the literal, or
   build it in two steps: `spec="origin/main"; git show "$spec":"$path"` where the
   `:` is outside the expansion.
2. **Be wary of a `git show` that displays a commit header** when a file's content
   was expected: that's the immediate symptom of this bug (the path was lost). Never
   reason from that output.
3. General zsh corollary (along with `fix-execution-zsh-pipestatus` and
   `fix-execution-zsh-word-splitting`): any shell idiom copied from a bash reflex must
   be checked for zsh before interpreting its result.

## Example

- ❌ **Before (incorrect)**: `MAIN=$(git rev-parse origin/main); git show $MAIN:src/a/b.ts`
  → zsh applies the `:s…` modifier → shows the whole commit or a mangled path.
- ✅ **After (correct)**: `git show "origin/main:src/a/b.ts"` → the file's content.
