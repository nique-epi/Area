# RULE: `npx` runs a command from the nearest `package.json`, not from the current folder — a CLI that reads its working folder is installed, then called

## Context

ARE-86 (Bruno collection in `api-ci`). The plan ran the collection with
`npx -y @usebruno/cli@4.4.0 run -r --env local` from `apps/api/bruno/`. It answered
`You can run only at the root of a collection` and exited 4, from the folder that holds
`bruno.json`. `npx -y -p @usebruno/cli@4.4.0 -c 'pwd'` printed `apps/api`: npm ran the command
from the nearest folder with a `package.json`, and `bru` reads `process.cwd()`
(`src/commands/run.js:685`). The same command had worked earlier on a copy of the collection
without `apps/api/package.json` above it, so the plan carried a check that did not discriminate.

## Mistake made

Wrote `npx <cli>` into a CI step for a CLI that reads its working folder, after testing it in a
folder that had no `package.json` above it.

## Root cause

`npx` was treated as "run this binary here". In a package, npm runs it from the package's root.

## Rule to apply

1. **A CLI that reads its working folder** (`bru`, a generator, anything that looks for a config
   next to it) **is installed, then called**: `npm install --global <pkg>@<version>` in CI, then
   the bare command with `working-directory:`. Locally, `npm install --prefix <scratch> <pkg>` and
   `<scratch>/node_modules/.bin/<cli>`.
2. **Before writing `npx <cli>` in a file, run `npx -y -p <pkg> -c 'pwd'` from the folder the step
   uses**: the printed folder is where the CLI will run.
3. **A command is tested in the tree it will run in**, never in a copy made elsewhere: the folders
   above it change what npm does.

## Example

- ❌ **Before (incorrect)**: `working-directory: apps/api/bruno` + `npx -y @usebruno/cli@4.4.0 run -r`
  → exit 4, `You can run only at the root of a collection`.
- ✅ **After (correct)**: `npm install --global @usebruno/cli@4.4.0`, then `bru run -r --env local`
  with `working-directory: apps/api/bruno` → 17 requests, 19 tests passed.
