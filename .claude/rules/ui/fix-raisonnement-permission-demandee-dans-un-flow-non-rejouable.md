---
paths:
  - 'apps/web/**'
  - 'apps/mobile/**'
---

# RULE: A permission requested in a non-replayable flow is unreachable after a reinstall — check the re-request path, not only the request path

## Rule to apply

For **each** runtime permission of the app:

1. **List all the request points** (`grep` of the permission launchers/requests) and, for each,
   write **under which condition the user reaches it**. A point located in a flow guarded by a
   server state (onboarding, account creation, first setup) is **unreachable** for any user whose
   account already exists.
2. **Explicitly walk through the "reinstall" scenario**: existing account + blank device. If no
   surface can request the permission in this scenario, it is a defect — not an edge case, it is
   the journey of every phone change.
3. **A cached access state must have a resume trigger nameable in the code.** A permission is
   changed **outside the app** (system settings), so coming back to the foreground is the only
   moment the answer may have changed (on Android: `LifecycleResumeEffect` /
   `ProcessLifecycleOwner`). Without it, granting the permission has no effect until the next cold
   start.
4. **The state must be displayable.** An `enum` that distinguishes "no permission", "services
   off" and "no fix" is only worth something if a surface renders it: otherwise the user can only
   guess, and support starts with "did you turn on location?".
5. **Check what the reference client does** before adding a prompt (in Yuno, the iOS app did not
   re-prompt either: it ranked from the account's declared area and only raised its
   `LocationGateScreen` after three simultaneous failures — because walling off a working app is
   what App Review sanctions, guideline 5.1.2(i)). Adding a request where the reference has none is
   a **journey change**, so a product call, never an implementation decision.

## Example

- ❌ **Before (incorrect)**: auditing "is the permission requested at the right time?" → launcher found in the onboarding → classified compliant. The user reinstalls, the onboarding is skipped, the permission is never requested again and the app says nothing.
- ✅ **After (correct)**: list the request points, walk through "existing account + blank device", find that none is reachable → defect; and check that the access state is re-resolved on return to the foreground, since it is outside the app that it changes.
