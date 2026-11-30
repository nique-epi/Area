# RULE: A chain that crosses a third-party console is only delivered once a real send has succeeded — and a local fallback can hide its total failure

## Rule to apply

1. **A feature whose chain crosses a third-party service configured elsewhere**
   (Firebase console, Stripe dashboard, Apple portal, an OAuth app registered on a provider's
   developer console, a provider's dashboard) **cannot be delivered on a green build.** The exit
   condition is **a successful real round trip**, observed end to end: a push received on a
   phone, a payment made, an email arrived, a REAction actually executed on the third-party
   service. As long as it is missing, the status is "written", not "delivered" — and the
   state/progress file says it that way.
2. **Look for the off-repo link first**, not last, when the code is correct on both sides and the
   behavior does not follow. Correct code that does not work points to the configuration, not to
   one more re-read.
3. **Never read a fallback as proof.** When a feature has a main path and a fallback path
   producing the same visible effect, the check must **cut off the fallback** or observe it in a
   window where it cannot play (here: app closed). "I see the badge" proves nothing until it has
   been determined **who** set it.
4. **A doc comment does not describe the intent of the design, only what was verified** — same
   reminder as `fix-process-instrument-before-reasoning-docs-are-truth.md` (point 4) and
   `fix-reasoning-present-code-is-not-behavior.md`. "The server sets the badge" should only have
   been written after seeing a badge set by the server.

### The fact not to rediscover — Firebase has TWO APNs slots

The Firebase console (Project settings → Cloud Messaging → Apple app configuration) exposes
**"APNs authentication key for development"** and **"… for production"** separately, while an
Apple `.p8` key is marked `[Sandbox & Production]` and covers both. Filling a single slot is
therefore silent and half working:

| Slot filled | Xcode build (`aps-environment: development`) | TestFlight / App Store (`production`) |
|---|---|---|
| development only | receives the pushes | **401 Invalid APNs credential** |
| both (same file) | receives | receives |

Corollary: **the `aps-environment` of the `.entitlements` file has no diagnostic value.** Xcode
overwrites it from the provisioning profile — dev profile → `development`, distribution profile →
`production` — whatever value is written. An archive showing `development` is therefore not an
anomaly, and fixing it in the `.entitlements` fixes nothing.

## Example

- ❌ **Before (incorrect)**: client + backend code correct, green build, PRs merged,
  `STATE.md` marked "all push work merged" → feature considered delivered. Weeks later, no push had
  ever arrived, and the badge set by the app in the foreground kept up the illusion of the
  opposite.
- ✅ **After (correct)**: before marking the feature delivered, `bun run push:test <token>` with
  the token read in Console.app, **app closed**, on a build of the same channel as the target
  (TestFlight). A `401 Invalid APNs credential` comes out in ten seconds and names the link; as
  long as it has not disappeared, the feature is not delivered.
