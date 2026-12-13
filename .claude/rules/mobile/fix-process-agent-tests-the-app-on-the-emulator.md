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
opened a screen of the kit. The same run also measured what the PR's known sign-out 403 leaves
behind: the session row stays in the database after the app signs out.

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
   read before the next action. A row is passed only on what the screenshot shows. This run is the
   on-screen check: the user no longer runs the table, and the PR still waits for the user's review
   like any other. A verdict the user gives on screen stays authoritative
   (`interpretation/fix-interpretation-validation-utilisateur-vaut-verification-ecran.md`).
2. **The report gives the table with the result of each row**, the rows not run and why, and every
   defect seen on the way, even outside the change (a status bar with white icons on a white
   screen is reported, not judged minor alone).
   The screenshots go in the PR description
   (`process/fix-process-pr-shows-its-screenshots.md`).
3. **A defect found on screen gets its fix and its check on screen again**, after a Metro restart
   with a cleared cache: Metro keeps the compiled CSS of the previous run.
4. **Server-side effects are checked on the server**, not on the screen: Mailpit's API for an
   email, a `psql` query for a row (a sign-out that leaves the session row has failed on the server,
   whatever the screen shows).
5. **Clean up afterwards**: stop Metro, remove the compose project with `down -v` (a `stop` keeps
   its database, and the next run starts with the rows of this one), remove files the tools generated
   in the worktree (`apps/mobile/.gitignore` written by `expo start`); `apps/mobile/android/` is
   git-ignored and stays.

### The setup that works (measured on 2026-12-08 on macOS, Expo SDK 58, Docker Compose 5.5, emulator on Android 17, API 37)

```bash
# API, database and Mailpit, in their own compose project; area-db already holds 5432
docker compose -p area-emu --env-file <scratchpad>/test.env -f compose.yml \
  -f <scratchpad>/compose.override.yml up -d --build server mailpit
curl -s http://127.0.0.1:8080/health/live
```

- `test.env` holds generated test values (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`,
  `BETTER_AUTH_SECRET=$(openssl rand -hex 32)`); the override maps postgres to `127.0.0.1:5433`
  with `ports: !override`.
- Boot: `~/Library/Android/sdk/emulator/emulator -avd <name> -no-snapshot-save -no-boot-anim` in
  the background, `<name>` taken from `emulator -list-avds` (`Pixel_10` here), then `adb devices`
  shows `emulator-5554`.
- Build: from `apps/mobile`, `JAVA_HOME=<JDK 17> ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a
  CI=1 bunx expo run:android --device emulator-5554`, in the background. The APK Dockerfile builds
  with JDK 17; the JDK of Android Studio was 25 here. Gradle keeps a JDK 17 under `~/.gradle/jdks/`.
  The command installs the debug APK and then keeps Metro running on port 8081: leave it running.
  The package scripts `bun run dev` and `bun run android` use port 8082 instead: with them, run the
  `adb reverse` and the restart command below on 8082, since the debug build looks for Metro there.
- Metro: `adb -s emulator-5554 reverse tcp:8081 tcp:8081`. To restart it with a cleared cache, stop
  that command and run `CI=1 bunx expo start --clear --port 8081` from `apps/mobile`, in the
  background; the installed app reconnects at its next launch. Never start `client_web`: it
  publishes port 8081. Launch the package explicitly,
  `adb shell monkey -p com.area.mobile -c android.intent.category.LAUNCHER 1`: another installed
  app also claims the `area://` scheme and opens a chooser.
- At the first launch, Android asks to allow AREA to find and connect to nearby devices;
  `dumpsys package com.area.mobile` lists it as `android.permission.ACCESS_LOCAL_NETWORK`. Refused,
  the app timed out reaching Metro at `10.0.2.2:8081` (logcat `TcpMetricsLogger … err=110` for the
  app's uid) and loaded once it was allowed. Reaching the API without it was not measured.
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
  with `@source "../..";`, Metro restarted with `--clear`, and the ten rows of the PR's table run with
  a screenshot each, plus two rows added on the way (a server that never answers, a wrong password).
