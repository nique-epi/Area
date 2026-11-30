---
paths:
  - 'apps/api/**'
  - 'apps/web/**'
  - 'apps/mobile/**'
  - 'packages/**'
---

# RULE: Before raising an SDK's log level, check what that level prints — an SDK in DEBUG can log credentials in clear text

## Rule to apply

1. **Before raising the log level of a third-party SDK** (globally or per module), grep its sources
   for the targeted level (`logger.d`, `log(DEBUG`, …) and read what the messages interpolate. If a
   single line can contain a token, a password, a session or PII, the level does not go up — we
   instrument **our** layer instead (a dedicated logger at the point where errors pass through,
   which only formats what we choose).
2. **A verbose log level is never left in place after the diagnosis.** It is set for a debug
   session, it is removed in the same cycle — at the latest in the PR that closes the diagnosis.
3. **A debug build flag (on Android, `BuildConfig.DEBUG`) is not an excuse**: a debug build runs on
   the user's personal phone, with real accounts; its logs (Logcat) are readable by any computer
   plugged in. What must not leak in release must not leak in debug either.

## Example

- ❌ **Before (incorrect)**: `defaultLogLevel = if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.INFO` — the auth module prints `Importing session UserSession(accessToken=eyJ…, refreshToken=…)` in Logcat.
- ✅ **After (correct)**: SDK level left at `INFO`; failures are traced by `AuthRepository.logFailure()` (tag `YunoAuth`), which formats the status, the code and the description — never a session.
