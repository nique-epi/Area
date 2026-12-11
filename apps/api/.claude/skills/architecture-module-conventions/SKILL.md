---
name: architecture-module-conventions
description: 'Use when creating or changing a module of apps/api (the NestJS server): "create a module", "scaffold a module", "add a controller / repo / service / cron / job / client", when a new `*.module.ts`, `*.controller.ts`, `*.repo.ts`, `*.service.ts`, `*.client.ts`, `*.cron.ts` or `*.processor.ts` is created, when a table is added or changed in `apps/api/prisma/`, or when an organisation question comes up (where does this file go, should this service be split, does it need a helper, a controller, a separate module). Sets the contract: deterministic folder layout, `<entity>.<role>.ts` names, repositories as the only place that touches the ORM, services that depend only on what other modules export, one client per third-party service, no circular dependency.'
---

# architecture-module-conventions

Every module added to or changed in `apps/api` follows a deterministic organisation: a file knows in
advance where it goes, how it is named, what it may import and what it exports.

Three concrete goals:

1. **No circular dependency**: the import graph is acyclic without `forwardRef`. A `forwardRef`
   signals a missing third module or an import that targets the wrong layer.
2. **One place per responsibility**: a `*.service.ts` orchestrates, a `*.repo.ts` talks to the
   database through the ORM, a `*.client.ts` talks to one third-party service, a `*.helper.ts` is
   pure, a `*.cron.ts` schedules, a `*.processor.ts` consumes a queue, a `*.monitor.ts` is an
   observability sink. No hybrid.
3. **No redundant prefix**: never `area-trigger.service.ts` beside `area.service.ts`. Either the code
   is in the main service, or it lives in `services/helpers/trigger.service.ts`. The folder already
   carries the prefix.

When a request leaves this layout (a service at the root of `src/`, a repo that calls a service, a
helper in a `utils.ts`), **propose the compliant version before writing**.

Read `apps/api/AGENTS.md` first (NestJS version newer than you know, ESM with `.ts` imports
through the `@/` alias, Vitest). `@nestjs/swagger` is set up (see `.claude/rules/api/swagger-api-docs.md`);
`class-validator`, `class-transformer` and a global `ValidationPipe` are not installed yet: the PR
that adds the first business route sets them up, after reading their chapters in the NestJS docs.
The layout below is the target for every module, `health/` included.

## 1. Vocabulary trap

In AREA, a **service** is a third-party platform a user connects (GitHub, Google, Discord…), with
its **actions** and **reactions**. In Nest, a **service** is an `@Injectable` class. Keep them apart
in names: the code that calls a platform's API is a **client** (`github.client.ts`), never a
`github.service.ts`.

## 2. Module layout

```
apps/api/src/<module>/                  or src/<domain>/<module>/ when a domain groups several
├── <module>.module.ts                  @Module, the DI entry point
├── index.ts                            public surface only, no side effect (see §8)
├── controllers/                        only if the module exposes HTTP
│   └── <module>.controller.ts
├── validators/                         request and response DTOs (class-validator + @nestjs/swagger)
│   └── <module>.dto.ts
├── models/                             types of the module's tables (the tables are in prisma/, §9)
│   └── <entity>.model.ts               generated Prisma types re-exported, plus domain types
├── repos/                              the ONLY place that touches the ORM
│   └── <entity>.repo.ts                one per main table
├── services/
│   ├── <module>.service.ts             main orchestrator, one per module
│   ├── helpers/
│   │   ├── <thing>.helper.ts           pure functions: no class, no DI, no I/O
│   │   ├── <thing>.helper.spec.ts      unit spec beside it (skill write-unit-tests)
│   │   └── <thing>.service.ts          narrow @Injectable helper
│   └── monitors/
│       └── <module>.monitor.ts         structured logs / telemetry, no business logic
├── clients/                            only if the module calls a third-party service
│   └── <service>.client.ts             the only class that calls that service's API or SDK
├── constants/
│   └── <module>.constants.ts           business constants (never in the env)
├── decorators/                         optional, decorators other modules apply
│   └── <thing>.decorator.ts
├── crons/                              optional, @nestjs/schedule
│   └── <verb>.cron.ts
├── jobs/                               optional, a queue (BullMQ or equivalent)
│   ├── index.ts                        producer-safe barrel, never exports a processor
│   ├── constants.ts                    queue names
│   ├── types.ts                        job data and result types, importable by producers
│   ├── <queue>-queue.module.ts         registers the queue, imported by producer and consumer
│   └── <verb>-<thing>.processor.ts     imported only by the consumer module
└── specs/
    ├── <entity>.fixture.ts             skill write-integration-tests
    └── <scenario>.integration.spec.ts
```

- **No file at the module root** except `<module>.module.ts` and `index.ts`.
- **No ad-hoc folder** (`utils/`, `lib/`, `core/`, `common/`): a pure function is a helper, an
  injectable is a helper service or deserves its own module.
- **No module without its `<module>.module.ts`.**
- `clients/`, `crons/`, `jobs/`, `models/`, `repos/` exist only when the module needs them.
- Business constants live in `constants/` (`.claude/rules/api/fix-architecture-config-metier-constantes-pas-env.md`);
  the env holds only what varies per deployment or is secret.

## 3. The module declaration

Providers are kept in a stable order by role: repos, services, clients, monitors, crons, processors.

```ts
import { Module } from '@nestjs/common';

@Module({
  imports: [UsersModule],
  controllers: [AreasController],
  providers: [AreaRepo, AreasService, TriggerService, AreasMonitor, PollTriggersCron],
  exports: [AreasService],
})
export class AreasModule {}
```

| Slot / role   | Holds                                                         | Typical mistake                                                                 |
| ------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `imports`     | Modules that export what we need, dynamic config              | Putting a service or repo there: that is a local provider                       |
| `controllers` | The module's controller                                       | A controller in `providers`                                                     |
| repos         | `XxxRepo`, database methods only                              | A repo that orchestrates several repos                                          |
| services      | Main orchestrator and `@Injectable` helpers                   | A pure function as a provider: it is a `.helper.ts`                             |
| clients       | `XxxClient`, one third-party service each                     | Calling `fetch` or an SDK from a service                                        |
| monitors      | Log / telemetry sinks                                         | Business decisions in a monitor                                                 |
| crons         | `@Cron` classes                                               | Business logic inside the cron instead of a call to the service                 |
| processors    | `@Processor(QUEUE)` classes                                   | Importing a processor from a producer module                                    |
| `exports`     | Only what another module injects                              | Re-exporting everything: it widens the public surface                           |

## 4. File names

The folder carries the module's identity; the file name says the **responsibility**.

| File                              | When                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| `<module>.module.ts`              | Always, one per module                                                                   |
| `<module>.controller.ts`          | HTTP. One controller per module; split into sub-modules otherwise                        |
| `<module>.dto.ts`                 | Request and response DTOs together; `<feature>.dto.ts` only for distinct sub-features    |
| `<entity>.model.ts`               | One per main table: its generated Prisma types and enums, plus domain types (§9)          |
| `<entity>.repo.ts`                | One per main table; a table only reached through its parent has no repo of its own      |
| `<module>.service.ts`             | The orchestrator, one per module                                                         |
| `<thing>.service.ts` in `helpers/`| Narrow `@Injectable` helper                                                              |
| `<thing>.helper.ts`               | Named exports of pure functions                                                          |
| `<service>.client.ts`             | Adapter of one third-party service: HTTP calls, SDK, token handling, error mapping       |
| `<module>.monitor.ts`             | Observability sink                                                                       |
| `<thing>.decorator.ts`            | A decorator other modules put on their classes or methods                                |
| `<verb>.cron.ts`                  | One class per cron, verb = action (`poll`, `refresh`, `purge`, `expire`)                 |
| `<verb>-<thing>.processor.ts`     | One processor per queue                                                                  |
| `<entity>.fixture.ts`             | Integration fixture (skill `write-integration-tests`)                                    |
| `fake-<things>.module.ts`         | Test-only Nest module of fake providers, in `specs/`                                     |

Forbidden: `<module>-<feature>.service.ts`, `*-utils.ts`, `*-handler.service.ts`, `helpers.ts` at the
module root. Names follow the data, not a process (`.claude/rules/api/fix-format-naming-donnees-pas-processus.md`).

## 5. HTTP: routes, DTOs, Swagger, Bruno

- Routes follow `.claude/rules/api/fix-architecture-routes-rest-conventions.md`.
- Swagger follows `.claude/rules/api/swagger-api-docs.md` in full: `@ApiTags` on the controller
  (same name as its Bruno folder), `@ApiBearerAuth()` on protected controllers, `@ApiOperation`,
  the success response and one decorator per real error status on each route, `@ApiProperty` on
  every DTO property, in the same change.
- Every route keeps its `.bru` file (`.claude/rules/api/bruno-api-tests.md`).
- A payload's shape follows the access rule of what it carries, not the screen that reads it
  (`.claude/rules/api/fix-architecture-forme-payload-regle-acces-pas-ecran.md`).
- The service returns entities or domain types; the controller maps them to the response DTO when
  the mapping is not a plain spread. A service never returns an HTTP DTO.

## 6. Services, helpers, clients, monitors

**The main service orchestrates, helpers execute.** When a method of `<module>.service.ts` grows,
name its sub-responsibility (schedule computation, payload templating, token refresh), move it to
`services/helpers/<thing>.service.ts` (needs DI) or `<thing>.helper.ts` (pure), and inject it.

| Aspect      | `<thing>.service.ts` (`@Injectable`)            | `<thing>.helper.ts`                         |
| ----------- | ----------------------------------------------- | ------------------------------------------- |
| Shape       | Class with constructor DI                       | Named exports of pure functions             |
| I/O         | Yes, through repos and clients                  | None, everything comes in as parameters     |
| Tested by   | Integration test                                | Unit test only                              |
| Use for     | Code that needs a repo, a client, another layer | Computation, parsing, formatting, mapping   |

**A sub-module rather than a helper** when at least two hold: it has its own persistence or
controller; several modules use it; it has its own domain boundary.

**A client** wraps one third-party service. It is the only class that imports that service's SDK or
builds its URLs (base URLs as named constants, `.claude/rules/code-style/fix-architecture-urls-et-valeurs-magiques-en-constantes.md`),
maps its errors to ours, and is the edge that integration tests mock. Services never call `fetch`
or an SDK directly.

**A monitor** receives typed business events (`triggered()`, `failed()`) and emits structured logs.
It never decides anything.

## 7. Crons and jobs

- `@Cron(expression, { name })` by default; name every job; a `try/catch` that logs in the cron
  method; the cron calls the module's service, it holds no business logic.
- `OnModuleInit` + `SchedulerRegistry.addInterval` only when the interval is known at runtime;
  say why in the commit body.
- Queues: the processor's decorator registers a worker when its file is imported, so `jobs/index.ts`
  exports the queue module, the constants and the job types, **never** the processor. The consumer
  module imports the processor directly from its file.

## 8. Circular dependencies and imports

1. **The model layer follows the ORM's own recommendation** for relations and file split (read its
   official docs before scaffolding models: for Prisma, the tables live in `apps/api/prisma/models/<module>/`
   and the module's `models/` re-exports their types, §9).
2. **Repos import only models.** A repo never imports a service, another repo, or a client.
3. **Services never import another module's repo**: they depend on that module's exported service.
   Missing method → add it to that service. A service never touches the ORM directly.
4. **`forwardRef` is a smell, not a solution**: extract the shared concept into a third module. If
   that cannot happen in this change, write why in the commit body and open a follow-up issue.
5. **Barrels re-export only**, with no code that runs at import.
6. **Imports**: through the `@/` alias (`src/`), `@generated/`, `@test/` or `@package.json`, never a
   relative path,
   and ending in `.ts` (ESM, see `AGENTS.md`); `bun run lint` refuses a relative import. Another
   module is imported through its `index.ts` barrel (`@/database/index.ts`), never through its
   internal files; `import type` for type-only imports; nothing imported "just in case".
7. **The barrel is the public surface**: the module class, its exported services, and the types
   and DTOs that other modules need to call them (the domain types those services return, the
   DTOs a caller passes). Each is re-exported by name; repos, clients, helpers and models used
   only inside the module stay out.

## 9. Prisma: tables in `prisma/`, types in the module

The ORM is Prisma 7 (`apps/api/prisma7.config.ts`). Its schema is not TypeScript, so the word
"model" names two different files, one on each side:

| Where                                            | Holds                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| `apps/api/prisma/models/<module>/*.prisma`       | The **tables**: Prisma models, enums, relations, indexes            |
| `apps/api/src/<module>/models/<entity>.model.ts` | Their **types** for the Nest module, plus the domain types Prisma cannot express |

### The tables

`apps/api/prisma/` is the schema folder: Prisma reads every `.prisma` file under it, recursively,
and nothing outside it. A `.prisma` file under `src/` is never read.

```
apps/api/prisma/
├── schema.prisma                   generator and datasource only
├── migrations/                     SQL generated by Prisma, committed
└── models/
    ├── auth/auth.prisma            Better Auth tables, written by `auth generate`, never by hand
    └── <module>/<entity>.prisma    one folder per Nest module, named like src/<module>/
```

- One `.prisma` file per main table, holding its enums and the tables only reached through it.
- A relation may point to a model of another file: `prisma validate` 7.10.1 accepts it, and it
  refuses the file when the opposite field is missing.
- Better Auth tables change only through its configuration and `auth generate`. The back-relations
  to AREA tables (`workflows Workflow[]` on `User`) are the only lines added by hand.

### The client

`prisma generate` writes the typed client to `apps/api/generated/prisma/`. It is not committed:
Turbo runs `db:generate` before every API task. One `PrismaService`, in `src/database/`, builds it
with the `@prisma/adapter-pg` driver adapter and is injected into the repos.

### The model file of a module

It re-exports the generated types and enums the module uses, and adds the domain types. It defines
no table and contains no code that runs.

```ts
// src/workflows/models/workflow.model.ts
export type { ProcessedEvent, Workflow, WorkflowRun } from '@generated/prisma/client.ts';
export { WorkflowRunStatus } from '@generated/prisma/client.ts';

// The shape of the jsonb column, which Prisma types as JsonValue only.
export type WorkflowDefinition = {
  trigger: { serviceId: string; actionId: string; params: Record<string, unknown> };
  reactions: { serviceId: string; reactionId: string; params: Record<string, unknown> }[];
};
```

### Who imports the generated client

| File                            | Imports `generated/prisma`                                        |
| ------------------------------- | ----------------------------------------------------------------- |
| `models/<entity>.model.ts`      | Yes, to re-export it                                              |
| `src/database/**`               | Yes, to build the client                                          |
| Tests (`*.spec.ts`, `test/`)    | Yes                                                               |
| Repos, services, controllers    | No: they import `@/<module>/models/<entity>.model.ts`             |

`apps/api/eslint.config.mjs` enforces the last row with `no-restricted-imports`. Only a repo calls
`this.prisma.<model>` (§8, rules 2 and 3).

### Changing the schema

1. Edit the `.prisma` file of the module, then `bunx prisma format` from `apps/api`.
2. `bun run db:migrate --name <change>` against the local PostgreSQL: Prisma writes
   `prisma/migrations/<timestamp>_<change>/migration.sql` and applies it.
3. Reread the SQL and commit it with the schema. A migration already on `main` is never edited:
   the next change is a new migration.
4. Update `docs/database/schema.dbml` in the same pull request.
5. CI applies every migration to an empty PostgreSQL 17 with `db:deploy`, then runs the e2e tests.
6. `docker compose up` applies them too: the `migrate` service runs `db:deploy` before `server`
   starts.

## 10. Procedure

1. **Boundary**: existing module or new one? One sentence of justification.
2. **Needs**: HTTP → controller, DTOs, Swagger, Bruno. New table → `.prisma` file, model file, repo,
   migration generated by `db:migrate` (never hand-written SQL), DBML update, fixture (§9). Third-party
   service → client. Scheduling → cron. Queue → jobs. Observability → monitor.
3. **Scaffold in this order**: module, models, migration, DTOs, repos, helpers, service, clients,
   controller, crons or jobs, fixtures and specs (skills `write-unit-tests`,
   `write-integration-tests`).
4. **Fill the module** by role; export only what another module injects.
5. **Audit** with the checklist, then run the gates and read their output:

```bash
bunx turbo run lint typecheck test test:integration test:e2e build --filter=@area/api
```

A failure caused by this change is fixed now; a failure on untouched files is reported with the
proof it predates the change.

### Checklist before "done"

- [ ] One file per responsibility, named `<entity>.<role>.ts`, no redundant prefix, no `utils`
- [ ] Repos import only models; services never import another module's repo nor the ORM
- [ ] Tables in `prisma/models/<module>/`; the generated client imported only by model files,
      `src/database/` and tests; migration SQL reread and committed with `docs/database/schema.dbml`
- [ ] Third-party calls only in a `*.client.ts`
- [ ] No `forwardRef`, or its reason in the commit body and a follow-up issue
- [ ] Routes: REST conventions, Swagger decorators, Bruno file
- [ ] `exports` and `index.ts` hold only the public surface; barrels have no side effect
- [ ] `jobs/index.ts` (if any) does not export a processor
- [ ] Lint, typecheck, test and build of `@area/api` green, with their output read

## 11. Antipatterns

- **Hybrid service** that returns HTTP DTOs: the controller maps, the service returns domain data.
- **Orchestrating repo** that injects another repo or a service.
- **Free functions in `utils.ts`** at the module root: they are helpers in `services/helpers/`.
- **Catch-all module** with one controller for three resources and five repos: split it into
  sub-modules under a domain folder.
- **Service that calls a platform directly** (`fetch('https://api.github.com/…')` in
  `areas.service.ts`): that is a client.
- **Barrel that re-exports everything** (`export * from '@/areas/repos/index.ts'`): only the public surface.
- **Processor imported by a producer**: import the queue module and types only.
- **Repo or service importing `generated/prisma`**: import the module's `@/<module>/models/<entity>.model.ts`.
- **A table written in a `.ts` file or a `.prisma` file under `src/`**: Prisma reads only
  `apps/api/prisma/`.

## 12. Report

When asked to create a module or add X: state the boundary, list the files to create with their
exact paths in the order of step 3, recall the migration and Swagger/Bruno obligations when they
apply, hand test writing to the test skills, audit with the checklist, and report the files
created or changed, the modules imported and exported, and the implementation choices made.
