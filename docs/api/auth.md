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

## Plug in a service

A signed-in user plugs a service into AREA through Better Auth's account linking. The tokens of
the provider are stored on a Better Auth `account` row, and AREA records the service in
`service_connection` (see [Database](../database/README.md#service-tokens)). Nobody signs in to
AREA through a provider: `POST /api/auth/sign-in/social` answers `404`.

| Service id | Provider (`provider`) | Scopes asked                                     |
| ---------- | --------------------- | ------------------------------------------------ |
| `github`   | `github`              | `read:user`, `user:email`, `repo`                |
| `discord`  | `discord`             | `identify`, `email`, `bot` (bot permissions set) |

The table is `OAUTH_SERVICES` in
[`connections.constants.ts`](../../apps/api/src/connections/constants/connections.constants.ts).

### Start

`POST /api/auth/link-social`, with the session cookie:

```json
{
  "provider": "github",
  "callbackURL": "http://localhost:8081/services",
  "errorCallbackURL": "http://localhost:8081/services",
  "disableRedirect": true,
  "additionalData": { "serviceId": "github" }
}
```

| Status | Body                                                           | When                                               |
| ------ | -------------------------------------------------------------- | -------------------------------------------------- |
| `200`  | `{ "url": "<provider authorization URL>", "redirect": false }` | The flow started                                   |
| `400`  | `{ "code": "UNKNOWN_OAUTH_SERVICE" }`                          | `serviceId` is unknown or not served by `provider` |
| `401`  | Better Auth's body                                             | No session                                         |

The server picks the scopes: any `scopes` sent by the client are replaced. `callbackURL` and
`errorCallbackURL` must be on the API's origin or on `WEB_CLIENT_URL`.

The client then sends the browser to `url`. The URL carries a `state` and a PKCE challenge
(`code_challenge`, `code_challenge_method=S256`).

### Return

The provider sends the browser back to `GET /api/auth/callback/<provider>`, the URL to register in
each provider's OAuth app (`<BETTER_AUTH_URL>/api/auth/callback/github`, `…/discord`). The API
then redirects to `callbackURL` once the service is plugged in, or to `errorCallbackURL` with an
`error` query parameter.

The return is refused, and nothing is written, when:

| Case                                                   | `error`                                      |
| ------------------------------------------------------ | -------------------------------------------- |
| `state` missing                                        | `state_not_found`                            |
| `state` unknown, altered or already used               | `state_mismatch`                             |
| `state` started in another browser or by another user  | `state_mismatch`                             |
| The session that started the flow ended                | `unable_to_link_account`                     |
| The provider account is plugged into another AREA user | `account_already_linked_to_different_user`   |
| The user refused access at the provider                | `access_denied`, passed on from the provider |

When Discord is plugged in, the user adds the AREA bot to a server, and Discord's token answer
names it (`guild.id`). AREA adds that server to the `resourceIds` of the connection, next to the
servers of earlier links; a return without a server keeps them. The Discord connector posts only
in a channel of those servers.

The `state` is single-use and expires after 10 minutes. It is bound to the browser by a signed
cookie, so the flow works only from the web client, where the session cookie is sent.

### See what is plugged in

`GET /connections`, with the session cookie, lists the services the user plugged in, sorted by
`serviceId`:

```json
[
  { "serviceId": "discord", "status": "CONNECTED" },
  { "serviceId": "github", "status": "NEEDS_RECONNECT" }
]
```

| Status | Body                                      | When       |
| ------ | ----------------------------------------- | ---------- |
| `200`  | `[{ serviceId, status }]`, possibly empty | A session  |
| `401`  | Nest's body                               | No session |

`status` is `CONNECTED` or `NEEDS_RECONNECT` (the provider no longer accepts the tokens: plug the
service in again). A service missing from the list is not plugged in. The answer carries no token
and no account id: the tokens stay on the `account` row.
