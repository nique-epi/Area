# RULE: Purging breaks a build until what does not grow back by itself is restored — and not everything ignored by git is a cache

## Rule to apply

Before any purge (disk space, worktrees, "cleaning" the repo), classify each target into **three**
categories, not two:

1. **True cache** — its disappearance is invisible, the next build repopulates it by itself. Free to
   purge: build output folders (on an Android/Gradle client: `build/` and `app/build/`, **except**
   point 3: the outputs of a shipped release), a project's `.gradle/` and `.kotlin/`,
   `~/.gradle/daemon/` (logs), `/.idea/caches`.
2. **Cache to restore** — regenerable, but its absence **costs or breaks** until an action has
   taken place. **Purge, then restore right away, in the same intervention** — never let the user
   discover the hole:
   - downloaded dependency caches (on Gradle: `~/.gradle/caches/`, including `modules-2`, all the
     dependencies — 2.3 GB measured on 2026-09-21 — and `~/.gradle/wrapper/dists`): downloaded
     again at the next build **if there is network**; offline, the build no longer passes.
     Restoration = an online build right away, from each checkout in use, with the project's build
     command, e.g.:
     ```bash
     /abs/path/checkout/gradlew -p /abs/path/checkout build
     ```
   - the build inputs **copied into a worktree** (the git-ignored config and secret files: `.env`,
     `local.properties`, `google-services.json`, …): they grow back through a copy from the main
     checkout, never by themselves.
3. **Not a cache at all** — it looks disposable and it is not. **Do not touch it without explicit
   agreement**, even when the user said "purge everything":
   - in the **main checkout**: the git-ignored config and secret files (`.env`, `local.properties`,
     `google-services.json`, …) — the only originals, ignored by git;
   - the **shipped signed bundles** (on Android: `app/release/`). R8's `mapping.txt` is embedded in
     the AAB (checked on `app-release.aab` on 2026-09-21:
     `BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map`), and it is what
     deobfuscates a crash coming from the Play Store; the same file under
     `app/build/outputs/mapping/` is **overwritten at each build**
     ([doc](https://developer.android.com/topic/performance/app-optimization/test-and-troubleshoot-the-optimization),
     read on 2026-09-21: the mapping file is overwritten every time the project is built, so a copy
     must be saved for each published release);
   - any keystore (`*.jks`, `*.keystore`), **including `~/.android/debug.keystore`**: deleted,
     Android Studio regenerates one with a **new key**, and the system only allows an update if the
     certificates match — the debug app installed on the phone no longer updates, it must be
     uninstalled, so its session and its data are lost
     ([doc](https://developer.android.com/studio/publish/app-signing), read on 2026-09-21);
   - `~/.android/avd/` (emulators **are** state: signed-in accounts, settings),
     `~/.android/adbkey*`, the Android SDK, `~/.gradle/jdks` (toolchains);
   - a `.claude/worktrees/` folder **present** in `git worktree list`: it is someone's work, it
     belongs to the post-merge purge of `fix-process-worktrees-inside-the-repo.md` (PR `MERGED`
     proven, zero WIP), not to a cleanup.

And in every case:

4. **Look before deleting.** A `.claude/worktrees/` folder **absent** from `git worktree list` is a
   dead leftover — but this is proven before removing it:
   ```bash
   git worktree list
   find .claude/worktrees/<folder> -type f | head        # what does it really contain?
   ```
   Empty folders are removed with `rmdir` (which refuses if anything is left). A registered
   worktree is removed with `git worktree remove` **without** `--force`: git refuses by itself if it
   carries uncommitted work.
5. **Measure first, announce, then delete** — never the reverse. A purge is reported with what was
   taken **and the cost at next use**, worded honestly: "2 GB downloaded again at the next build" is
   a cost, "the app no longer starts until `.env` is recreated" is another.
6. **Check that the tool still works afterwards**, on the real project, before saying it is done:
   the project's build command (e.g. `gradlew -p <checkout> build`), and the main checkout's
   `git status --short` identical to what it was before.

## Example

- ❌ **Before (incorrect)**: "purge the unused worktrees" → `rm -rf .claude/worktrees/*` then `git clean -fdx` to "start clean" → a worktree with an open PR disappears with its WIP, `secrets.properties` and `app/release/app-release.aab` too; the build stays green, the app crashes at launch, and the mapping of the version in prod no longer exists locally.
- ✅ **After (correct)**: `git worktree list` → the registered worktrees go through the post-merge purge of `fix-process-worktrees-inside-the-repo.md`; the unregistered folders are **inspected** (`find … -type f`) then removed; nothing ignored by git is touched in the main checkout; a build re-run at the end proves everything works, and the report says what was taken and what it will cost.
