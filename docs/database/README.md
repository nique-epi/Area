# Database

[`schema.dbml`](schema.dbml) describes the PostgreSQL 17 database of the application server: every
table, column, index, enum and foreign key. It is written in
[DBML](https://dbml.dbdiagram.io/docs/), a text format for database schemas.

## View it

- Paste the file into [dbdiagram.io](https://dbdiagram.io) to get the diagram.
- In VS Code, the "DBML Live Preview" extension renders it next to the file.

## Source of truth

The database is built from the Prisma schema in [`apps/api/prisma/`](../../apps/api/prisma/) and
its migrations in `apps/api/prisma/migrations/`. The schema is split by module: `schema.prisma`
holds the generator and the datasource, and `models/<module>/*.prisma` hold the tables. This file
is a hand-written picture of the result. **A pull request that adds a migration updates `schema.dbml` too.** When the two disagree,
the migration SQL is right.

## Migrations

`docker compose up` applies the migrations by itself. The `migrate` service runs
`prisma migrate deploy` once PostgreSQL is healthy, then exits, and `server` and `worker` start only
after it succeeded. On a database that is already up to date it applies nothing. When a migration fails,
`docker compose up` stops with `service "migrate" didn't complete successfully` and
`docker compose logs migrate` shows the SQL error.

After pulling a new migration, run `docker compose up --build` without naming a service. With
`docker compose up --build server`, Compose 2.38 rebuilds the `migrate` image but starts its old
container again, and the new migration is not applied.

By hand, from the repository root:

| Command                              | Effect                                                             |
| ------------------------------------ | ------------------------------------------------------------------ |
| `bun run db:deploy`                  | Apply the pending migrations to the database of `apps/api/.env`    |
| `bun run db:status`                  | List the migrations and say which ones are not applied             |
| `bun run db:migrate --name <change>` | Write a new migration from the schema and apply it, in development |
| `docker compose run --rm migrate`    | Apply the pending migrations to the Compose database               |
| `bun run db:seed`                    | Write the development data to the database of `apps/api/.env`      |

A failed migration stays recorded in the database, and Prisma refuses to apply anything until it
is settled. Fix the SQL, mark the migration as rolled back in the database where it failed, then
apply again:

| Database                   | Command                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------- |
| The one of `apps/api/.env` | `bunx prisma migrate resolve --rolled-back <migration>`, from `apps/api`                |
| The Compose one            | `docker compose run --rm migrate bunx prisma migrate resolve --rolled-back <migration>` |

## Development seed

`bun run db:seed` gives every developer the same data to work on. It needs the migrations applied
and the Prisma client generated (`bun run --cwd apps/api db:generate`), and writes three rows:

| Row      | Content                                                                     |
| -------- | --------------------------------------------------------------------------- |
| User     | `dev@area.local`, email already verified, so no confirmation link is needed |
| Account  | The password sign-in of that user: `area-dev-password`                      |
| Workflow | "Seed workflow", owned by that user, with no trigger and no reaction yet    |

The seed creates what is missing and puts the shared values back, so running it again leaves one
user, one sign-in and one workflow, with the name, the password and the workflow above: a developer
who changed them gets the shared data again. The workflow stays empty until the first
service exists; its trigger and reactions are added to the seed then.

The seed never runs by itself. Prisma 7 runs it only on `prisma db seed`, which is what
`bun run db:seed` calls: `migrate dev`, `migrate deploy` and the `migrate` service of Compose apply
migrations and nothing else. The seed is not part of the server image, and it refuses to start
in two cases, before it opens the database: when `NODE_ENV` is `production`, which that image sets,
and when the host of `DATABASE_URL` is not `localhost`, `127.0.0.1` or `postgres`, the name of the
Compose database. The password above is public, so the account must never reach a database that
is shared or deployed.

## Tables

| Table                | Owner       | Holds                                                    |
| -------------------- | ----------- | -------------------------------------------------------- |
| `user`               | Better Auth | A person with an AREA account                            |
| `session`            | Better Auth | A signed-in session                                      |
| `account`            | Better Auth | A way to sign in, and the OAuth tokens of a provider     |
| `verification`       | Better Auth | Email confirmation and reset tokens                      |
| `service_connection` | AREA        | A service the user plugged into AREA, and its state      |
| `workflow`           | AREA        | A workflow: its trigger and reactions, stored as `jsonb` |
| `workflow_run`       | AREA        | One execution of a workflow                              |
| `processed_event`    | AREA        | An event a hook already handled, so it never runs twice  |

The four Better Auth tables are generated by its CLI (`auth generate`, better-auth 1.7.29, Prisma
adapter), in `apps/api/prisma/models/auth/auth.prisma`. Do not change them by hand: change the
Better Auth configuration and generate again.

## Secrets in `account`

- **`password` is hashed, not encrypted.** Better Auth hashes it with scrypt before writing it, and
  a hash cannot be turned back into the password. Only the local sign-in row
  (`providerId = 'credential'`) has one. No AREA code reads or writes this column.
- **`accessToken` and `refreshToken` must be read back** to call the services, so they cannot be
  hashed: they are encrypted. Better Auth's `account.encryptOAuthTokens` option is on: it encrypts
  them with XChaCha20-Poly1305 and a key derived from `BETTER_AUTH_SECRET` before writing them, and
  decrypts them when it reads them back. The key and the evidence are in
  [SEC-CRYPTO](../features/SEC-CRYPTO.md).
- **`idToken` stays in clear text**: Better Auth does not encrypt it. GitHub and Discord send none;
  Google's is an OpenID identity token, which calls no API as the user.

## Service tokens

The tokens of a service plugged into AREA stay in `account`, where Better Auth refreshes them.
`service_connection` holds no token: it points to the `account` row (`accountId`), names the
service (`serviceId`, the key `/about.json` exposes) and keeps its state (`CONNECTED` or
`NEEDS_RECONNECT`). `resourceIds` lists what the user handed to AREA while plugging the service
in: for Discord, the servers the bot joined, which bound where the bot may post. Removing a
service deletes its `service_connection` row and leaves the sign-in methods alone.

Life of the tokens of a service (the flow is described in [Authentication API](../api/auth.md#plug-in-a-service)):

| Moment                                       | What happens                                                                                                                                                                                                              |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The user plugs it in                         | Better Auth trades the code for the tokens and writes them on the `account` row of the provider (created, or updated when the provider is already linked). AREA upserts the `service_connection` row in the same request. |
| A service of the same provider is plugged in | The same `account` row is reused: its scopes are merged, and the new `service_connection` row points to it.                                                                                                               |
| The access token expires                     | Better Auth's `getAccessToken` refreshes it with the refresh token and writes the new tokens on the row.                                                                                                                  |
| At rest                                      | Encrypted by Better Auth (XChaCha20-Poly1305, hex). Before it was on, in clear text ([evidence](../features/SEC-CRYPTO.md#before-encryption)).                                                                            |
| A workflow uses it                           | The worker decrypts the access token with `BETTER_AUTH_SECRET`, without refreshing it: a GitHub OAuth app token does not expire, and Discord posts with the bot.                                                          |
| The user removes it                          | Not built yet: revoking the tokens at the provider is AREA's to write, Better Auth's `unlink-account` does not.                                                                                                           |
