# SEC-CRYPTO: encryption at rest

AREA keeps a token for every service a user plugs in, so that workflows can call GitHub or Discord
as that user while they are away. SEC-CRYPTO stores those tokens encrypted, so that a stolen copy of
the database does not let anyone call those services as the user.

This file holds the evidence. The part before encryption was captured on 2026-12-10 at 16:53 UTC,
on commit `fec5be6` of `feat/55-api-oauth-link-social` (the OAuth2 flow of T08.1), before the
encryption of T08.2.

## Sensitive data in the database

The tokens of a service live on the provider's `account` row of Better Auth, not in
`service_connection` (see [Service tokens](../database/README.md#service-tokens)).

| Column                                   | Holds                                                                       | Stored as on 2026-12-10                             | Covered by SEC-CRYPTO                                |
| ---------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------- |
| `account.accessToken`                    | Token that calls a service as the user (GitHub `repo` scope)                | Clear text                                          | Yes, T08.2                                           |
| `account.refreshToken`                   | Token that mints new access tokens, valid for months                        | Clear text                                          | Yes, T08.2                                           |
| `account.idToken`                        | OpenID identity of the user at the provider                                 | Clear text, empty for GitHub and Discord            | No: Better Auth does not encrypt it, see [Key](#key) |
| `account.password`                       | Password of the email sign-in                                               | scrypt hash                                         | No: a hash cannot be read back                       |
| `account.accountId`                      | User id at the provider                                                     | Clear text                                          | No: an identifier, not a secret                      |
| `session.token`                          | Value of the session cookie: whoever has it is signed in as the user        | Clear text                                          | No, open point below                                 |
| `verification.value`                     | Email confirmation, and the OAuth state of a link under way (PKCE verifier) | Clear text; an OAuth state expires after 10 minutes | No: short-lived                                      |
| `user.email`, `user.name`, `user.image`  | Personal data                                                               | Clear text                                          | No, personal data (SEC-GDPR)                         |
| `session.ipAddress`, `session.userAgent` | Personal data                                                               | Clear text                                          | No, personal data (SEC-GDPR)                         |
| `workflow.definition`                    | Workflow steps, which may later hold secrets typed by the user              | `jsonb`, clear text                                 | To review with the webhook service (T28)             |

`service_connection` holds no secret: it points to the `account` row. The Better Auth secret and the
OAuth client secrets live in the environment, never in the database.

Open point: `session.token` is a bearer secret in clear text too. Whoever reads it can sign in as the
user until the session expires (7 days). SEC-CRYPTO covers the delegated tokens; whether to hash the
session token is a separate decision.

## Key

Better Auth encrypts `account.accessToken` and `account.refreshToken` itself: its
`account.encryptOAuthTokens` option is on in `apps/api/src/auth/services/helpers/auth.helper.ts`.

| Point         | What happens (better-auth 1.7.29)                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Algorithm     | XChaCha20-Poly1305, authenticated encryption with a random 24-byte nonce for every value (`dist/crypto/index.mjs`, `rawEncrypt`)     |
| Key           | SHA-256 of `BETTER_AUTH_SECRET`, the secret that also signs the session cookies                                                      |
| Stored as     | Hex: nonce, ciphertext and tag                                                                                                       |
| Read back     | Better Auth decrypts when it reads a token back (`getAccessToken`, refresh); a workflow asks it for the token, never the database    |
| Altered value | The tag does not match: decryption fails                                                                                             |
| `idToken`     | Not encrypted: Better Auth never encrypts it. GitHub and Discord send none; Google's is an OpenID identity token, which calls no API |

Providing the key:

1. Make it: `openssl rand -base64 32`. The server refuses fewer than 32 characters.
2. Put it in the environment of the server, never in the repository nor in the database: the root
   `.env` for `docker compose`, `apps/api/.env` for `bun run dev` (both are ignored by git, and
   neither `.env.example` holds a value), the secret store of the host anywhere else.
3. Without it the server does not start: `BETTER_AUTH_SECRET must hold at least 32 characters…`.
   Better Auth alone would fall back, outside production, to a default secret written in its own
   code; AREA refuses that at boot.
4. A database that holds tokens written before encryption was on: run `bun run db:encrypt-tokens`
   once from `apps/api` (or `docker compose run --rm -e BETTER_AUTH_SECRET migrate bun run
   db:encrypt-tokens`). It encrypts the tokens still in clear text and can run again safely.

Changing or losing the key signs every user out and leaves the stored tokens unreadable: users
plug their services in again. The key is not dedicated to the tokens, so a leaked
`BETTER_AUTH_SECRET` exposes the sessions and the tokens together. Rotation without loss
(`BETTER_AUTH_SECRETS`, versioned secrets) comes with T22.

## Before encryption

### Claim

Before T08.2, a dump of the database hands out the tokens of every plugged-in service in clear text,
and those tokens work as they are.

### Attack scenario

Someone gets a copy of the database: a leaked backup, a dump left on a laptop, read access to the
PostgreSQL volume. They read `account.accessToken` and call GitHub or Discord as the user, with the
scopes AREA was granted (`repo` on GitHub: read and write on every repository of the user), without
knowing any password and without the user noticing. The refresh token keeps that access alive after
the access token expires.

### Reproduction

1. Run the API with the OAuth apps set, then plug GitHub and Discord into an account (see
   [Plug in a service](../api/auth.md#plug-in-a-service)).
2. Dump the whole database, as an attacker with the volume would:

   ```bash
   docker compose exec -T postgres pg_dump -U area -d area --data-only --column-inserts > dump.sql
   grep -n -o -E "'gho_[A-Za-z0-9]{4}" dump.sql
   ```

3. Call each provider with the access token read from `dump.sql`:

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' -H 'Authorization: Bearer <GitHub token from dump.sql>' https://api.github.com/user
   curl -s -o /dev/null -w '%{http_code}\n' -H 'Authorization: Bearer <Discord token from dump.sql>' https://discord.com/api/oauth2/@me
   ```

### Observed evidence

The dump (`pg_dump` 17.12, 94 lines) holds the GitHub token on line 41:

```text
41:'gho_U5R6
```

The two rows of `account`, with each token cut after its first characters for this file:

```sql
INSERT INTO public.account (id, "accountId", "providerId", "userId", "accessToken", "refreshToken", "idToken", "accessTokenExpiresAt", "refreshTokenExpiresAt", scope, password, "createdAt", "updatedAt") VALUES ('1FVmx0Ehdpwr3VeDUZ0Ota9ea9Ql8nUM', '183361730', 'github', 'kCNWXUANTcGNFl4cfFsF8XgiWhrTJVx6', 'gho_U5R6…', 'ghr_RNTy…', NULL, '2026-12-11 00:35:12.39', '2027-06-10 16:35:12.39', 'read:user,repo,user:email', NULL, '2026-12-10 16:35:13.223', '2026-12-10 16:35:13.223');
INSERT INTO public.account (id, "accountId", "providerId", "userId", "accessToken", "refreshToken", "idToken", "accessTokenExpiresAt", "refreshTokenExpiresAt", scope, password, "createdAt", "updatedAt") VALUES ('tymziUvLo38NtYA0jahhVlVJcPHO0rtB', '351274896480796674', 'discord', 'kCNWXUANTcGNFl4cfFsF8XgiWhrTJVx6', 'MTU4MDYx…', 'RlrfEWf5…', NULL, '2026-12-17 16:40:07.87', NULL, 'identify,email', NULL, '2026-12-10 16:40:08.58', '2026-12-10 16:40:08.58');
```

The full values, as read from the dump:

| Token                 | Length | SHA-256                                                            |
| --------------------- | ------ | ------------------------------------------------------------------ |
| GitHub access token   | 40     | `ffb2b0e92552046f1967c311867ccb07232c324fcac54aeb2c306fb2e4a37c6d` |
| GitHub refresh token  | 80     | `414d0e0e6f50fb8d0a0b38927afbedf4c615a9decdc29364ed8acbd43d077f9d` |
| Discord access token  | 57     | `ad2f4c0b9554ff646c4f2578d10750c73253250f8d09fd8b3f05d4a530b35d43` |
| Discord refresh token | 30     | `a84e87528ebb8322f81204b0338bd8643aa12cae65d35131107b80732ded5d2a` |

Step 3, with the access tokens read from the dump:

| Request                                  | Answer |
| ---------------------------------------- | ------ |
| `GET https://api.github.com/user`        | `200`  |
| `GET https://discord.com/api/oauth2/@me` | `200`  |

Both stolen tokens work: the claim holds.

The full tokens are not kept in this repository, and the dump was deleted. Right after the capture,
both tokens were revoked with the app credentials: `DELETE https://api.github.com/applications/<client
id>/token` answered `204`, `POST https://discord.com/api/oauth2/token/revoke` answered `200`. The same
two requests of step 3 then answered `401`, and GitHub refused the dumped refresh token
(`bad_refresh_token`). Discord documents that revoking a token revokes every token of the same
authorization, its refresh token included.

## After encryption

### Claim

With T08.2, a dump of the database holds no usable token: `accessToken` and `refreshToken` are
ciphertext, and a value read from the dump is refused by the provider.

### Reproduction

1. Run the API with the OAuth apps set and a `BETTER_AUTH_SECRET` of your own, then plug GitHub and
   Discord into an account.
2. Read the tokens with SQL, then dump the database:

   ```bash
   docker compose exec -T postgres psql -U area -d area -c 'SELECT "providerId", left("accessToken", 30), left("refreshToken", 30) FROM account'
   docker compose exec -T postgres pg_dump -U area -d area --data-only --column-inserts > dump.sql
   grep -c 'gho_' dump.sql
   ```

3. Call each provider with the `accessToken` value read from `dump.sql`, as in step 3 above.

### Observed evidence

Not captured yet.
