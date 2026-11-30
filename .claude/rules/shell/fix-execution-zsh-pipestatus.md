# RULE: Recovering the exit code of a piped command in zsh (not `PIPESTATUS`)

## Context

While testing the lint-staged hook, I wanted to capture the real exit code of
`bunx lint-staged ... | tail -15`. I wrote `${PIPESTATUS[0]:-$?}`. This project's shell
is **zsh** (see environment). Displayed result: `exit: 0` even though lint-staged had
clearly **failed** (`[FAILED] prettier --check`).

## Mistake made

Read a false/misleading exit code: I concluded "exit 0" on a command that had failed,
because of an incorrect way of retrieving the pipe status.

## Root cause

`PIPESTATUS` (uppercase, 0-indexed) is a **bash** variable. In **zsh** the equivalent
variable is `$pipestatus` (lowercase, **1-indexed**). `${PIPESTATUS[0]}` is therefore
empty in zsh → the fallback `:-$?` returns `tail`'s exit code (the last command in the
pipe), always 0. I assumed bash semantics in a zsh shell.

## Rule to apply

1. **Never read the exit code of a command through a pipe to judge its success.**
   `$?` after a pipe = the exit code of the **last** command in the pipe.
2. To get the real exit code of a command under test: run it **without a pipe**,
   redirect the output to a file, then read `$?` immediately:
   `cmd > /tmp/out.txt 2>&1 ; echo "exit: $?"`.
3. If reading a pipe status is truly needed in zsh, use `$pipestatus[1]`
   (lowercase, 1-indexed), not `${PIPESTATUS[0]}`.

## Example

- ❌ **Before (incorrect)**: `bunx lint-staged | tail -15 ; echo ${PIPESTATUS[0]:-$?}` → shows 0 even on failure.
- ✅ **After (correct)**: `bunx lint-staged > /tmp/ls.txt 2>&1 ; echo "exit: $?"` → real exit code (1 on failure).
