# RULE: In zsh, unquoted `$(...)` is NOT word-split — never pass a list of files that way

## Context

During the mass repo rename (`*.repository.ts` → `*.repo.ts`), I wanted to apply
`perl -pi` to all `.ts` files:

```sh
files=$(find src -name '*.ts')
perl -pi -e '...' $files
```

Result: `Can't open src/main.ts` + `... follow.fixtures.ts: File name too long.`
and **no substitution applied at all** (neither classes nor paths). I first thought
only `main.ts` was the problem, when in fact **no** file had been edited.

## Mistake made

Assumed **bash** semantics (automatic word-splitting of an unquoted variable) in a
**zsh** shell. In zsh, unquoted `$files` is passed as **a single
argument** = the whole list of paths glued together → a giant "filename" that perl
cannot open (`ENAMETOOLONG`). The command failed silently (no `set -e`),
and since nothing had been renamed, I then misdiagnosed the state.

## Root cause

The project's shell is **zsh** (see environment). Unlike bash, zsh does
**not** word-split the unquoted expansion of `$(...)` or of a variable
(the `SH_WORD_SPLIT` option is disabled by default). A multi-line list stays a single word.

## Rule to apply

1. **Never pass a list of files via `cmd $var` or unquoted `cmd $(...)` in
   zsh.** It doesn't split the way it does in bash.
2. To apply a command to a set of files, use **`find ... -print0 |
xargs -0 cmd`** (robust, handles spaces/newlines):
   `find src -name '*.ts' -print0 | xargs -0 perl -i -p script.pl`
3. If splitting a variable in zsh is genuinely needed: `${(f)var}` (split on newline)
   or `${=var}` (split on IFS) — but prefer `find -print0 | xargs -0`.
4. **Always verify the actual effect** of a mass rename/substitution with a control
   `grep` (expected count) **before** concluding, rather than trusting the absence
   of a displayed error. A pass that edits nothing can go unnoticed.

## Example

- ❌ **Before (incorrect)**: `files=$(find src -name '*.ts'); perl -pi -e 's/A/B/g' $files`
  → in zsh, perl receives one giant argument, edits nothing (`File name too long`).
- ✅ **After (correct)**: `find src -name '*.ts' -print0 | xargs -0 perl -i -p /tmp/rename.pl`
  → each file edited, then `grep -rc 'B' src` to confirm the count.

## Recurrence (2026-08-22) — `env $L cmd` sent a migration to the REMOTE database

While proving an `up→down→up` migration, I factored the local overrides into a
variable: `L="DATABASE_URL= DB_HOST=127.0.0.1 …"` then `env $L bun run db:migrate`.
In zsh, `$L` is not split: `env` received ONE single argument,
`DATABASE_URL="DB_HOST=127.0.0.1 DB_PORT=…"`. `DB_HOST` therefore stayed the one from
`.env` = **remote Supabase**, and the migration was applied in prod (a `DROP CONSTRAINT`,
with no data loss — but it was a branch migration, not yet merged). The output even
showed `Database: DB_HOST=127.0.0.1 …`: a clue that the URL had swallowed the
list, which I didn't read before chaining `revert` and `migrate`.

Reinforced rule:

1. **Never pass environment overrides through an unquoted variable** (`env $L`,
   `$OVERRIDES bun …`). Write them **literally** before each command, or
   `export` them in the same Bash call right before it (`export DATABASE_URL= DB_HOST=… ;
bun run db:migrate`) — never factor them into a zsh variable.
2. **Before any `db:migrate` / `db:revert` / `db:generate` command, read the
   `Database:` line of the output and verify `127.0.0.1`** BEFORE running a second one.
   A schema command = one command, one read; not a blind `up ; down ; up` chain.
3. If the target was remote: don't try to "fix" it alone — immediately report
   to the user the exact state (migration applied, DDL, reversibility)
   and the way back (`bun run db:revert` from the branch that carries the file).

## Recurrence (2026-09-04) — a command in a variable, `$G log …`

While automating a commit split, I factored the invocation into a
variable: `G="git -C $R"` then `$G log -1 …`. In zsh, unquoted `$G` remains ONE word:
the shell looked for an executable named `git -C /…/Survivor`, the `$(…)` substitution
came back empty, and my safeguard ("is this commit empty?") wrongly concluded that
the commit was not empty. A whole call wasted on the same trap as the
`perl $files` case in this rule.

Reinforced rule: **a command meant to be reused is a function, never a
variable** — `gitr() { git -C "$R" "$@"; }` then `gitr log …`. If a variable is
unavoidable, expand it with `${=G}`, but the function remains the safe form.
