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

| Column                                   | Holds                                                                       | Stored as on 2026-12-10                             | Covered by SEC-CRYPTO                    |
| ---------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------- |
| `account.accessToken`                    | Token that calls a service as the user (GitHub `repo` scope)                | Clear text                                          | Yes, T08.2                               |
| `account.refreshToken`                   | Token that mints new access tokens, valid for months                        | Clear text                                          | Yes, T08.2                               |
| `account.idToken`                        | OpenID identity of the user at the provider                                 | Clear text, empty for GitHub and Discord            | Yes, T08.2                               |
| `account.password`                       | Password of the email sign-in                                               | scrypt hash                                         | No: a hash cannot be read back           |
| `account.accountId`                      | User id at the provider                                                     | Clear text                                          | No: an identifier, not a secret          |
| `session.token`                          | Value of the session cookie: whoever has it is signed in as the user        | Clear text                                          | No, open point below                     |
| `verification.value`                     | Email confirmation, and the OAuth state of a link under way (PKCE verifier) | Clear text; an OAuth state expires after 10 minutes | No: short-lived                          |
| `user.email`, `user.name`, `user.image`  | Personal data                                                               | Clear text                                          | No, personal data (SEC-GDPR)             |
| `session.ipAddress`, `session.userAgent` | Personal data                                                               | Clear text                                          | No, personal data (SEC-GDPR)             |
| `workflow.definition`                    | Workflow steps, which may later hold secrets typed by the user              | `jsonb`, clear text                                 | To review with the webhook service (T28) |

`service_connection` holds no secret: it points to the `account` row. The Better Auth secret and the
OAuth client secrets live in the environment, never in the database.

Open point: `session.token` is a bearer secret in clear text too. Whoever reads it can sign in as the
user until the session expires (7 days). SEC-CRYPTO covers the delegated tokens; whether to hash the
session token is a separate decision.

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

To be written with T08.2: the same dump shows ciphertext in `accessToken` and `refreshToken`, and
step 3 fails with the values read from it.
