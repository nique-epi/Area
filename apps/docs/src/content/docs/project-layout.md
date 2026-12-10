---

title: Project layout
description: What each folder of the repository holds, what it never holds, and where a new file goes.
---

The repository is a TypeScript monorepo: a Bun workspace whose tasks are run by Turborepo. One `bun install` at the root installs every app, and one `bun.lock` pins every dependency. This page is a map: it names the folders, what each holds and what it never holds.

```
area/
├── apps/
│   ├── api/       # application server and worker
│   ├── web/       # web client
│   ├── mobile/    # Android client
│   └── docs/      # this site
├── docs/          # ADRs, reference files, design, project plan
├── .claude/       # rules and skills for coding agents
├── .github/       # CI workflows and the pull request template
├── compose.yml    # builds and runs the three parts
└── turbo.json     # the tasks every app shares
```

A folder `packages/` is reserved for code shared between the apps. It does not exist yet: the workspace declares it, and nothing is shared today.

## Who may depend on what

- A client never imports code from `apps/api`, and the server never imports code from a client. They meet over HTTP only.
- A business rule lives in `apps/api`. A client displays and forwards.
- Code two apps need goes to `packages/`, never copied from one app to the other.

## `apps/api`: the application server

NestJS run by Bun, linted by ESLint and Prettier, tested with Vitest. Biome skips this folder.

```
apps/api/
├── src/
│   ├── main.ts          # entry point of the API
│   ├── worker.ts        # entry point of the worker
│   ├── connectors/      # the registry, the catalogue, and the module of each service
│   └── <module>/        # one folder per module: auth, health, mail, queue…
├── prisma/              # schema split by module, and the migrations
├── test/                # end-to-end tests, *.e2e-spec.ts, and the test containers
├── bruno/               # request files for the routes
└── docker/
```

A unit test sits beside the file it tests (`*.spec.ts`). A test that needs the database, Redis or an email goes to the `specs/` folder of its module (`*.integration.spec.ts`), or to `test/` when it goes through HTTP. See [Application server](/Area/server/).

## `apps/web`: the web client

Next.js as a static export, served by nginx on port 8081. Formatted and linted by Biome, tested with Vitest.

```
apps/web/
├── src/
│   ├── app/             # routes (App Router), under [locale]/
│   ├── components/
│   ├── i18n/            # locale routing
│   └── messages/        # en.json, fr.json
├── scripts/             # check-client-only.ts, run by the lint task
└── docker/              # Dockerfile and nginx.conf
```

It never holds a route handler or a `"use server"` directive: the export is static and every rule lives in the server.

## `apps/mobile`: the Android client

Expo with Expo Router, formatted and linted by Biome, tested with Jest. Its Docker image builds the APK that the web client serves at `/client.apk`.

```
apps/mobile/
├── src/
│   ├── app/             # routes only
│   └── __tests__/
├── assets/
└── docker/
```

A dependency is added with `bunx expo install <package>` from `apps/mobile`, never with `bun add`, so its version matches the Expo SDK.

## `apps/docs`: this site

Starlight on Astro. See [Writing documentation](/Area/writing-documentation/).

```
apps/docs/
├── astro.config.mjs     # title, sidebar, plugins
└── src/
    ├── content/docs/    # one file per page
    ├── components/      # Pipeline, BarChart
    └── styles/          # theme.css: the colors of the site and of the diagrams
```

## `docs`: files that are not pages

| Folder           | Holds                                                                               |
| ---------------- | ----------------------------------------------------------------------------------- |
| `docs/adr/`      | architecture decision records, one file per decision, never rewritten once accepted |
| `docs/api/`      | reference of the API, one file per topic                                            |
| `docs/database/` | `schema.dbml`, the picture of the database, and its README                          |
| `docs/design/`   | the screens of the clients, as PNG files and their source                           |

## Where a new file goes

| You add…                  | It goes to                                                                        |
| ------------------------- | --------------------------------------------------------------------------------- |
| A route, a service, a job | `apps/api/src/<module>/`                                                          |
| A table or a column       | `apps/api/prisma/models/<module>/`, with a migration                              |
| A web page                | `apps/web/src/app/[locale]/`                                                      |
| A mobile screen           | `apps/mobile/src/app/` for the route                                              |
| A page of this site       | `apps/docs/src/content/docs/`, and its entry in the sidebar of `astro.config.mjs` |
| A decision record         | `docs/adr/`, numbered after the last one                                          |
| A CI workflow             | `.github/workflows/`                                                              |
