# Authentication API

Better Auth serves authentication under `/api/auth/*` (sign-up, sign-in, sign-out, session).

Each route, with its request body and responses, is on `/docs` under the `auth` tag, and the
generated client (`@area/api-client`) exposes it. The error responses there show only
`{ message }`: Better Auth also sends a `code` (for example `EMAIL_NOT_VERIFIED`), which its
generated description leaves out.

## Rate limits

Counted per client IP and per path, successful requests included. Past the limit, the API
answers `429 Too Many Requests` with `{ "message": "Too many requests. Please try again later." }`
and an `X-Retry-After` header giving the seconds to wait.

| Path                                                                    | Limit                     | Source                                                                                             |
| ----------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| `/api/auth/sign-in/*`                                                   | 5 requests / 60 seconds   | `SIGN_IN_RATE_LIMIT` in [`auth.constants.ts`](../../apps/api/src/auth/constants/auth.constants.ts) |
| `/api/auth/sign-up/*`                                                   | 3 requests / 10 seconds   | Better Auth default                                                                                |
| `/api/auth/request-password-reset`, `/api/auth/send-verification-email` | 3 requests / 60 seconds   | Better Auth default                                                                                |
| any other `/api/auth/*` path                                            | 100 requests / 10 seconds | Better Auth default                                                                                |

The window restarts from the last accepted request: once 60 seconds have passed without one,
sign-in works again.

The counters live in the API process memory: a restart resets them, and two API instances would
not share them.

## Client IP

The API faces its clients directly, so it takes the client IP from the TCP connection and writes
it to the `x-area-client-ip` header that Better Auth reads, replacing any value the client sent.
If a reverse proxy is put in front of the API, enable Express `trust proxy` for that proxy so the
IP is read from its `X-Forwarded-For` instead of the proxy's own address.
