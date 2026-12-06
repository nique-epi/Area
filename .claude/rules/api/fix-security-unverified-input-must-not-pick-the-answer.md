---
paths:
  - 'apps/api/**'
---

# RULE: An answer that depends on an account's state is only given to a caller proven by a checked credential — a different refusal is an oracle

## Context

ARE-45 (sign-up with email confirmation). Better Auth accepts a verification link again once the
email is verified, so a `hooks.before` middleware was added on `/verify-email` to refuse a used
link. To find the account, the hook read the email from the token with `decodeJwt`, which does
**not** check the signature, then answered `EMAIL_ALREADY_VERIFIED` when that account was verified.

The plan even listed the case "forged token carrying a verified user's email → 401
`EMAIL_ALREADY_VERIFIED`, still refused" and accepted it. The review sub-agent found the flaw: a
token with `{"alg":"none"}` and any email gets `EMAIL_ALREADY_VERIFIED` when that email has a
verified account and `INVALID_TOKEN` otherwise. Anyone could test emails one by one, with no
password, while Better Auth works to hide exactly this (generic sign-up answer for a taken email,
500 ms floor on `/send-verification-email`).

## Mistake made

Judged the hook by one question, "is the request refused?", and not by the second one, "do two
refusals differ according to data the caller has not proven they own?". Read the claim from the
token before checking it, because the route checks it anyway, one step later.

## Root cause

A refusal felt safe because it is a refusal. But the content of an error is an answer too: two
error codes chosen by the state of an account leak that state. The check that would have closed
it (the signature) ran in the route, after the hook had already answered.

## Rule to apply

1. **Before answering according to the state of an account** (exists, verified, banned, has a
   password), **check the credential that proves the caller may learn it**: the token's signature
   and expiry, the session, the password. A claim read from an unchecked token, a header or a body
   never selects the answer.
2. **Decode only after verifying.** Use `jwtVerify` (or the library's own check) with the same
   secret and algorithms as the route it guards; `decodeJwt` is for logs and debugging, never for
   a decision.
3. **A hook that runs before a route inherits none of the route's checks.** List what the route
   verifies, and redo the checks the hook's answer depends on.
4. **Test it with a forged input**: a token signed with another secret and an unsigned
   (`alg: none`) token, both carrying the email of a verified account, must get the same answer as
   a token that is not a JWT at all. Watch that test fail on the old code.
5. **In a plan's truth table, a row whose answer differs from the "invalid" row for a forged input
   is a finding**, even when both answers are refusals.

## Example

- ❌ **Before (incorrect)**: `readTokenEmail(token)` with `decodeJwt`, then
  `findUserByEmail(email)` → `EMAIL_ALREADY_VERIFIED` for a forged token naming a verified email,
  `INVALID_TOKEN` for any other.
- ✅ **After (correct)**: `readVerifiedTokenEmail(token, ctx.context.secret)` with `jwtVerify` and
  `algorithms: ['HS256']`; a forged or unsigned token returns `null`, the hook does nothing, and the
  route answers `INVALID_TOKEN` as for any invalid link (`test/sign-up-verification.e2e-spec.ts`,
  "answers a forged link for a verified email like any invalid link").
