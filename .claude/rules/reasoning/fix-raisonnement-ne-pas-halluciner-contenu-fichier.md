# RULE: Never reason about the content of a file that has not actually been read

## Context

During a refactor of the `user` module, several `Read` calls failed silently
(returning "File does not exist" because of wrong paths), and `src/libs/database`
did not exist. Instead of stopping, I "imagined" the content of the files and
built a complete plan on a fictitious Drizzle model (`displayName`, `bio`, `authId`,
`isActive`) when the real code uses **TypeORM** with totally different fields
(`username`, `firstName`, `age`, `sex`, `birthDate`…). I even asked the user a
question based on this invented model.

## Mistake made

- Treated failed / empty `Read` calls as if they had returned content.
- Inferred the stack (Drizzle) from a loaded skill, without checking against the
  actual files (the real stack is TypeORM).
- Batched a failure-prone shell glob (`printf .../schema/*`) with critical
  `Write`/`rm` calls: the glob's error cancelled the whole batch (fortunately —
  otherwise I would have written fake files).

## Root cause

Trust in a mental representation of the code instead of the tools' actual output.
A skill describes a reference project — it doesn't necessarily describe THIS project.

## Rule to apply

1. **No claim or decision about a file without a `Read` that actually returned
   its content.** A "File does not exist" response, an empty result, or an
   error = STOP: relocate the file (`Glob`/`find`) before continuing. Never
   "fill in" missing content by inference.
2. **Verify the actual stack against the project's files before applying an
   architecture skill.** A skill may describe a different stack (e.g.
   Drizzle/`@SmartModule`) than the repo's (e.g. TypeORM/`@Module`). Follow the
   real code; only borrow the skill's agnostic principles (SRP, repo = the only
   DB layer, naming without a redundant prefix, minimal exports).
3. **Never batch a failure-prone call (glob with no match, command with a
   non-zero exit) in the same block as `Write`/`Edit`/`rm`.** Separate
   reconnaissance from writing.

## Example

- ❌ **Before (incorrect)**: `Read` returns "File does not exist" → I carry on
  assuming the model has `id`, `authId`, `email`, `bio` and I code against that.
- ✅ **After (correct)**: `Read` fails → `find`/`Glob` to locate the real path →
  `Read` the real file → I observe TypeORM + `username`/`firstName`/… → I code
  against the real thing.
