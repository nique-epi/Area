# RULE: A decision motivated by a constraint of the source platform is NEVER transposed — it is re-evaluated for the target client

## Rule to apply

Before transposing an element from one client to another (e.g. from the web client to the Android
client, or from a reference app to ours), **read its justification** (in the index, the code, the
comments) and classify it:

1. **Product decision** (copy, states, information hierarchy, features) → transposed.
2. **Constraint of the source platform** (a store rule, an API missing on the source platform, an
   idiom of its UI framework, its hardware) → **not transposed**; the need is re-evaluated for the
   target client, and it is settled with the user if the result changes the screen (which provider
   comes first, which style).

Special case of **auth providers**: a provider tied to the source platform's ecosystem (e.g. Apple
Sign-In) only appears on the target client on an explicit product decision — never by default of
parity.

## Example

- ❌ **Before (incorrect)**: "iOS puts Apple first, filled" → a "Continue with Apple" button at the top of the Android screen.
- ✅ **After (correct)**: the index says "App Store constraint 4.8" → constraint of the source platform → on Android: Spotify (the product provider) first, Apple absent unless the user decides otherwise.
