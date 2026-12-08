---
paths:
  - 'apps/mobile/**'
---

# RULE: A mobile change is run on the Android emulator by the agent itself — green Jest tests never stand for the screen

## Context

ARE-94 (server address and email sign-in, PR #34) passed lint, typecheck, 17 Jest tests, the
Android build and a code review. The on-screen table was handed to the user. When the user asked
the agent to run it on the emulator, the first screen came up with no styling at all: no padding,
no layout, buttons with no background, text under the status bar.

Cause: uniwind compiles Tailwind from the folder of its CSS entry file only, and
`src/core/theme/global.css` holds no class name, so the compiled stylesheet was empty
(`stylesheet: {}` in the bundle). Jest renders components without the compiled stylesheet, so no
test could see it. The defect had been on `main` since the kit was added, because no one had
opened a screen of the kit. The same run also measured the sign-out limit the PR described: the
session row stays in the database after the app signs out.

## Mistake made

Delivered a mobile feature on the evidence of tests that never draw a pixel, and left the only
check that does to the user.

## Root cause

The plan rule made the on-screen check a procedure for the user. On mobile that check is the only
one that runs the real bundle: the compiled styles, the native permissions, the network of the
device, the stored session across a restart.

## Rule to apply

1. **Before announcing a mobile change ready**, the agent builds the app, installs it on the
   emulator and runs the plan's table *action → expected on screen* itself, one screenshot per row,
   read before the next action. A row is passed only on what the screenshot shows.
2. **The report gives the table with the result of each row**, the rows not run and why, and every
   defect seen on the way, even outside the change (a status bar with white icons on a white
   screen is reported, not judged minor alone).
3. **A defect found on screen gets its fix and its check on screen again**, after a Metro restart
   with a cleared cache: Metro keeps the compiled CSS of the previous run.
4. **Server-side effects are checked on the server**, not on the screen: Mailpit's API for an
   email, a `psql` query for a row (a sign-out that leaves the session row has failed on the server,
   whatever the screen shows).
5. **Clean up afterwards**: stop Metro and the compose project, remove files the tools generated
   in the worktree (`apps/mobile/.gitignore` written by `expo start`); `apps/mobile/android/` is
   git-ignored and stays.

### The setup that works (measured on 2026-12-08, Expo SDK 58, emulator `Pixel_10`)

```bash
# API, database and Mailpit, in their own compose project; area-db already holds 5432
docker compose -p area-emu --env-file <scratchpad>/test.env -f compose.yml \
  -f <scratchpad>/compose.override.yml up -d --build server mailpit
curl -s http://127.0.0.1:8080/health/live
```

- `test.env` holds generated test values (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`,
  `BETTER_AUTH_SECRET=$(openssl rand -hex 32)`); the override maps postgres to `127.0.0.1:5433`
  with `ports: !override`.
- Boot: `~/Library/Android/sdk/emulator/emulator -avd Pixel_10 -no-snapshot-save -no-boot-anim`
  in the background, then `adb devices` shows `emulator-5554`.
- Build: from `apps/mobile`, `JAVA_HOME=<JDK 17> ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a
  CI=1 bunx expo run:android --device emulator-5554`. The APK Dockerfile builds with JDK 17; the
  JDK of Android Studio is 25. Gradle keeps a JDK 17 under `~/.gradle/jdks/`.
- Metro: `adb -s emulator-5554 reverse tcp:8081 tcp:8081`. Launch the package explicitly,
  `adb shell monkey -p com.area.mobile -c android.intent.category.LAUNCHER 1`: another installed
  app also claims the `area://` scheme and opens a chooser.
- Android asks for the nearby devices permission at the first launch of the debug build. It covers
  local network access on this Android version: refused, the app reaches neither Metro nor the API.
- The API is `http://10.0.2.2:8080` from the emulator (the host's loopback).
- Screens: `adb exec-out screencap -p > shot.png`, then `sips -Z 900 shot.png`, then read it. Input:
  `adb shell input tap <x> <y>` (device pixels, 1080 wide), `adb shell input text '<text>'`, and
  `KEYCODE_BACK` to close the keyboard before the next tap.
- Emails: `curl -s http://127.0.0.1:8025/api/v1/messages`, then the message's `Text` for the link.

## Example

- ❌ **Before (incorrect)**: lint, typecheck, Jest and the Android build green → PR opened with an
  on-screen table "for the user" → every screen of the kit renders unstyled.
- ✅ **After (correct)**: the app is built and launched on `emulator-5554`, the first screenshot
  shows a screen without styling, the empty stylesheet is traced to uniwind's scan folder, fixed
  with `@source "../..";`, Metro restarted with `--clear`, and the twelve rows of the table run with a
  screenshot each.
