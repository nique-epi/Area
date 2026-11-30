---
paths:
  - 'apps/api/**'
  - 'apps/web/**'
  - 'apps/mobile/**'
  - 'packages/**'
---

# RULE: Base URLs, magic numbers and magic strings — NEVER inline, always in named top-level constants

## Context

In the FCM adapter (`push/services/helpers/fcm.service.ts`, push-notifications PR),
the send URL was **built inline in the method**:
`const url = `https://fcm.googleapis.com/v1/projects/${this.projectId}/messages:send``,
plus scattered magic numbers/strings (status `404`/`410`, regex
`UNREGISTERED|NOT_FOUND`, `slice(0, 200)`), and untyped `throw new Error('...')` calls.
The user spotted the hardcoded URL immediately: "What is this hardcoded base url????"

## Mistake made

1. Base URL of an external service **buried in a method body** instead of a
   top-level module constant (while the neighboring `OAUTH_TOKEN_URL` was, itself, a constant —
   an inconsistency within the same file).
2. Inline magic numbers / magic strings (meaningful HTTP codes, error-matching regex,
   truncation sizes) with no name carrying the intent.
3. Errors thrown as raw `new Error(...)` from an adapter, with no typed error class —
   impossible for the caller to discriminate via `instanceof`.

## Root cause

Adapter code written "as it flows": literals stay wherever they were first
typed. Named values should instead live in top-level typed constants
or in a dedicated `constants/` module.

## Rule to apply

1. **Any base URL of an external service = a named top-level constant** (in the
   adapter file or `<module>/constants/`). Env variable **only** if the value varies by deployment
   (self-hosted endpoint, sandbox vs prod) — a fixed public URL (FCM, Google OAuth) is a
   code constant, not an env variable.
2. **Zero magic numbers / magic strings in method bodies**: any literal carrying
   meaning (a discriminating HTTP code, a classification regex, a TTL, a truncation size, a divisor)
   gets a **name** as a top-level constant. The test: if you have to read the context to
   understand what the literal is worth, it must be named.
3. **Adapters throw typed errors**: a dedicated error class per failure family
   (`class FcmTokenExchangeError extends Error`), never a raw `throw new Error('...')`.
   The caller must be able to discriminate via `instanceof` without parsing a message.
4. Intra-file consistency matters: if one URL in the file is a constant, ALL of them are.

## Example

- ❌ **Before (incorrect)**:
  ```ts
  const url = `https://fcm.googleapis.com/v1/projects/${this.projectId}/messages:send`;
  if (response.status === 404 || response.status === 410 || /UNREGISTERED|NOT_FOUND/.test(body)) ...
  throw new Error(`FCM token exchange failed (${response.status})`);
  ```
- ✅ **After (correct)**:
  ```ts
  const FCM_API_BASE_URL = 'https://fcm.googleapis.com/v1';
  const STALE_TOKEN_STATUSES = [404, 410];
  const STALE_TOKEN_ERROR_PATTERN = /UNREGISTERED|NOT_FOUND/;

  const url = `${FCM_API_BASE_URL}/projects/${this.projectId}/messages:send`;
  throw new FcmTokenExchangeError(response.status, body);
  ```
