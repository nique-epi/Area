# RULE: A pull request that changes a screen shows its screenshots in its description, stored on a `pr-media/<branch>` branch

## Context

PR #34 (ARE-94, server address and sign-in on mobile) was run on the Android emulator, one
screenshot per row of its test table. The description listed the rows and their results in words;
the screenshots stayed in the agent's scratch folder. The user asked to put them in the description,
the way the Android client of Yuno (`yuno-project/kotlin-frontend`) does it. That repository has no
written rule for it: the convention was read from three of its pull requests (119, 124 and 126),
which all do the same thing.

## Mistake made

Described what the screen showed instead of showing it. A reviewer had to trust a sentence
("Yellow alert about the unconfirmed account") or run the app.

## Root cause

The emulator rule asked for one screenshot per row and a report, but said nothing about where the
screenshots go. A file in a scratch folder is lost when the session ends.

## Rule to apply

1. **A pull request that changes what a screen shows** (web or mobile) **has a `## Screenshots`
   section** in its description, after `## Testing`: one table row per row of the test table, the
   action, then the screenshot.
2. **The images live on their own branch, `pr-media/<head branch of the PR>`**
   (`pr-media/feat/94-mobile-server-url-and-sign-in`), created from the PR's last commit, with one
   commit that adds them under `pr-media/<issue id in lowercase>/`, numbered in the order of the
   table: `pr-media/are-94/01-first-launch.png`. They never go on the PR's own branch: the images
   would be merged into `main`.
   ```bash
   git -C <worktree> switch -c pr-media/<head branch>
   mkdir -p pr-media/<id> && cp <screenshots> pr-media/<id>/
   git add -- pr-media/<id>
   git commit -m 'chore(pr-media): screenshots for <ID>'
   git push -u origin pr-media/<head branch>
   git switch <head branch>
   ```
   Pushing that branch starts no workflow: every workflow runs on `pull_request` or on a push to
   `main` only.
3. **Each image is linked by the SHA of that commit**, never by the branch name, so a later push
   cannot change what the description shows, and with `?raw=true` so GitHub serves the image:
   ```html
   <img src="https://github.com/nique-epi/Area/blob/<media sha>/pr-media/<id>/01-first-launch.png?raw=true" width="260">
   ```
   A phone screenshot is shown 260 pixels wide, so two or three fit side by side (kotlin-frontend
   PR 119 does so; its PRs 124 and 126 use plain Markdown images).
4. **Open each link before saving the description** (`curl -s -o /dev/null -L -w '%{http_code}\n'`
   on it must print `200`), then read the description on GitHub once.
5. **The repository is public**: a screenshot shows only test data (accounts in `example.test`, the
   emulator's `10.0.2.2`), never a real address, token or email.
6. **New screenshots after a change go in a new commit on the same `pr-media/` branch**, and the
   description is updated with the new SHA. The branch is **kept** after the PR is merged, as
   kotlin-frontend keeps its 16 `pr-media/*` branches: deleting it leaves the commit reachable from
   no ref, and nothing guarantees GitHub keeps serving its images. Only its worktree is removed
   (`fix-process-worktrees-inside-the-repo.md`).

## Example

- ❌ **Before (incorrect)**: "Sign in before confirming → Yellow alert about the unconfirmed
  account", and the screenshot left in the scratch folder.
- ✅ **After (correct)**: the same row with
  `<img src="https://github.com/nique-epi/Area/blob/<media sha>/pr-media/are-94/07-unconfirmed.png?raw=true" width="260">`,
  the image committed on `pr-media/feat/94-mobile-server-url-and-sign-in`.
