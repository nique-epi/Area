---
paths:
  - 'apps/mobile/**'
  - 'apps/web/**'
---

# RULE: The client tests use no mock — they render the real code and talk to a real HTTP server

## Context

PR #34 (ARE-94, server address and sign-in on mobile) shipped 17 green Jest tests. Each one replaced
a part of the app with `jest.mock` or `jest.fn`: `fetch`, the `useServer` hook, the Better Auth
client, `expo-router`. The user asked for a rule against mocks and for the PR's tests to be
rewritten without them.

Rewritten against a real HTTP server, the tests found what the mocks had hidden:

- the app relies on the React Compiler (`reactCompiler: true` in `app.json`) to keep one Better Auth
  client per address, while jest-expo compiles without it;
- `expoClient` reads the app's scheme from the `expo-constants` manifest, which jest-expo leaves
  empty, so in Jest no session request was ever sent;
- the `expo-secure-store` stub answers `undefined` where the real module answers `null`, and the
  navigation took `undefined` for a saved address.

None of these could fail a test that replaced the provider and the client.

## Mistake made

Tested each screen with its dependencies replaced by doubles that answered what the test expected.
The tests checked that a screen calls the function it was given, not that the app works.

## Root cause

A mock is the quickest way to isolate a screen. It also removes every behavior of the code it
replaces: its timing, its failures, its own requests, and the setup it needs to run at all.

## Rule to apply

1. **No `jest.mock`, `jest.doMock`, `jest.fn`, `jest.spyOn`, `vi.mock`, `vi.fn` or `vi.spyOn`** in
   the tests of `apps/mobile` and `apps/web`, and no hand-written object standing in for a module of
   the app. Before committing, this must print nothing:
   ```bash
   git grep -n -E '(jest|vi)\.(mock|doMock|fn|spyOn)\(' -- apps/mobile/src apps/web/src
   ```
   Calibrated on PR #34: it printed the 11 mocks of `c26df59`, before the rewrite. On `84ca50a`, after
   it, it prints one line, the `vi.mock('next/navigation', …)` of the web home page test, which
   was on `main` before this rule and is left to its own change.
2. **A screen is tested inside the real app**: the real providers, the real navigation
   (`renderRouter('src/app')` from `expo-router/testing-library` on mobile), the real client of the
   API. The test acts as the user does (types, presses) and asserts on what the screen shows.
3. **The API is replaced by a real HTTP server the test starts** on `127.0.0.1`, port 0
   (`apps/mobile/src/__tests__/support/api-server.ts`). It answers with the bodies the real
   dependency writes, read in its installed sources and cited (`better-auth/dist/api/routes/sign-in.mjs`
   for sign-in), and records every request, so the test can assert what the app sent. A failure is
   tested for real too: a closed server, an error status.
4. **A callback the test passes as a prop is a plain function** that records what it receives
   (`onPress={() => presses++}`), never a `jest.fn`.
5. **What the test runner cannot run is restored, never faked further.** jest-expo replaces the
   native modules with stubs: those stubs stay, since no native code runs in Jest. Where a stub
   breaks the real code, the setup gives it the real value instead (`app.json` as the
   `expo-constants` manifest, Node's `fetch` from `undici` in place of the `fetch` stub, Node's web
   streams), in `apps/mobile/jest.setup.ts`. Write the reason in the commit body, not in the file.
6. **Prove each test can fail**: break the behavior it guards (remove the error code it maps, keep
   the trailing slash it trims), run it, read it go red, put the code back.
7. **The API keeps its own skills**: `write-unit-tests` (no mock) and `write-integration-tests`
   (real database, a mock only at the adapter of a third-party service).

### The traps met on the way (measured on 2026-12-08, Expo SDK 58, jest-expo 58.0, Jest 30.5)

- `renderRouter` calls `jest.useFakeTimers()`: call `jest.useRealTimers()` right after it, or the
  HTTP client never gets its response.
- jest-expo compiles without the React Compiler: the Jest transform passes
  `supportsReactCompiler: true` in the Babel caller, as Metro does for the app.
- Better Auth ships ESM and `.mjs` files: they are added to `transformIgnorePatterns` and the
  script transform matches `\.m?[jt]sx?$`.
- A CSS import goes through a transform that returns an empty module: `moduleNameMapper` does not
  apply, because Babel has already rewritten `@/` into an absolute path.

## Example

- ❌ **Before (incorrect)**:
  ```tsx
  jest.mock('@/core/network/server-provider', () => ({
    useServer: () => ({ authClient: { signIn: { email: mockSignIn } } }),
  }));
  mockSignIn.mockResolvedValue({ error: { code: 'EMAIL_NOT_VERIFIED' } });
  ```
- ✅ **After (correct)**:
  ```tsx
  await openSignIn({ 'POST /api/auth/sign-in/email': () => emailNotVerified });
  await signIn();
  expect(await screen.findByText(/pas encore confirmé/)).toBeOnTheScreen();
  ```
  with the real app rendered and `emailNotVerified` holding the 403 body Better Auth writes.
