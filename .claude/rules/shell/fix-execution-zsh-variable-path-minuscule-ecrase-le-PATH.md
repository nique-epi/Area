# RULE: In zsh, `path` (lowercase) is the array alias for `PATH` — assigning it in a script destroys the PATH for the rest of the call

## Context

While building HTML captures of the `/me`, `/me/history`, `/me/partners` pages, I wrote
a shell loop:

```sh
for pg in me me-history me-partners; do path=$(echo $pg | sed 's#-#/#'); curl … "$path" …; done
```

Every following command failed: `command not found: curl`, `python3`, `sed`,
`head`. Nothing was broken on the machine: the `path` variable I had just assigned
**is** zsh's `PATH`, and I had replaced it with the string `me`.

## Mistake made

Used `path` as a working variable name in a zsh shell. The assignment
`path=…` rewrites `PATH` (zsh ties the `path` array and the `PATH` string together),
and every external command for the rest of the call becomes unfindable — including
the ones that should have produced the deliverable.

## Root cause

Bash reflex: in bash, `path` is an ordinary variable. In zsh, several lowercase names
are **special parameters tied** to their uppercase counterpart:
`path`/`PATH`, `cdpath`/`CDPATH`, `fpath`/`FPATH`, `manpath`/`MANPATH`, `psvar`,
`module_path`, `watch`. Writing to them has an immediate global effect on the process.
Same family of bash→zsh porting traps as `PIPESTATUS`, word-splitting, and the `:`
modifiers already documented.

## Rule to apply

1. **Never name a shell variable `path`, `cdpath`, `fpath`, `manpath`,
   `module_path`, `watch`, `psvar`** in zsh. Use `route`, `url_path`, `p`, `dir`…
   instead.
2. **When several basic commands suddenly become "not found,"** don't diagnose the
   machine: first look for an assignment to `path` (or an `export PATH=` without
   `$PATH`) in the preceding call.
3. **A variable carrying a URL path should be named after what it contains**
   (`route`, `endpoint`), not after the generic word `path`.

## Example

- ❌ **Before (incorrect)**: `for pg in …; do path=$(echo $pg | sed 's#-#/#'); curl "http://localhost:3000/$path"; done`
  → `command not found: curl` for the rest of the call.
- ✅ **After (correct)**: `for pg in …; do route=$(echo $pg | sed 's#-#/#'); curl "http://localhost:3000/$route"; done`
