# RULE: A command that writes `bun.lock` runs with the Bun version the repository pins — never with whatever `bun` the machine has

## Context

Adding the documentation site (`apps/docs`), I ran `bun install` to add its packages. The
repository pins `bun@1.4.5` in the `packageManager` field of the root `package.json`, and its
`bun.lock` is at `lockfileVersion` 2. The `bun` on the machine was 1.3.14. The install rewrote the
lockfile at `lockfileVersion` 1 and moved the versions of packages no change had asked to move.
I saw it in `git diff --stat bun.lock`, restored the file and ran the install again with
`npx -y bun@1.4.5 install`.

Later in the same work, `bun audit` with the local Bun answered
`Error loading lockfile: UnknownLockfileVersion`: the older Bun cannot even read the file.

## Mistake made

Ran a command that rewrites the lockfile without comparing `bun --version` with the version the
repository pins.

## Root cause

`bun` on the `PATH` looked like "the project's Bun". The pin lives in `package.json` and nothing
stops an older binary from writing an older lockfile format: the install exits 0.

## Rule to apply

1. **Before any command that writes `bun.lock`** (`bun install`, `bun add`, `bun remove`,
   `bun update`, `bunx expo install`), compare `bun --version` with the `packageManager` field of
   the root `package.json`. When they differ, run the command through the pinned version:
   `npx -y bun@1.4.5 install`, `1.4.5` being the version read in `packageManager`.
2. **After it, read the lockfile's header and its diff**: `head -3 bun.lock` still shows the
   `lockfileVersion` of `origin/main`, and `git diff --stat bun.lock` is explained by the packages
   added or removed. A diff that moves versions nobody asked to move is the symptom.
3. **Prove the result the way the CI does**: `npx -y bun@1.4.5 install --frozen-lockfile`,
   with the same version, exits 0.
4. **A lockfile conflict is resolved by regenerating it**, never by editing its markers: take the
   lockfile of `origin/main`, run the install with the pinned version, then check points 2 and 3.
   Before the merge commit, compare the result with both parents, as
   `fix-process-merge-auto-comparer-aux-deux-parents.md` asks for every lockfile:
   `git diff --stat HEAD -- bun.lock` and `git diff --stat MERGE_HEAD -- bun.lock`. A rebase has
   no `MERGE_HEAD`: compare with the new base, `git diff --stat origin/main -- bun.lock`.
5. **`UnknownLockfileVersion` from a `bun` command means the local Bun is older than the pin**:
   rerun the command through the pinned version; nothing is wrong with the lockfile.

## Example

- ❌ **Before (incorrect)**: `bun install` with Bun 1.3.14 in a repository pinned to 1.4.5 →
  `bun.lock` rewritten at `lockfileVersion` 1, exit 0.
- ✅ **After (correct)**: `bun --version` → 1.3.14, `packageManager` → `bun@1.4.5` →
  `npx -y bun@1.4.5 install` → `head -3 bun.lock` shows `"lockfileVersion": 2` →
  `npx -y bun@1.4.5 install --frozen-lockfile` exits 0.
