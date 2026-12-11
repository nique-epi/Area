# AGENTS.md

This app's version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation, with a markdown page per chapter.

Nest's packages are ESM only, and this project is ESM too: imports go through the `@/` alias (`src/`), `@generated/` (the Prisma client), `@test/` (e2e helpers) or `@package.json`, never a relative path, and name the `.ts` file (`@/auth/auth.module.ts`, allowed by `allowImportingTsExtensions` since `tsc` only type-checks), `__dirname` doesn't exist (use `import.meta.dirname`), and tests run on Vitest, so mocks are `vi.fn()`, not `jest.fn()`.

Bun runs the app (`bun run dev`, `bun run build`); Node only runs Vitest and ESLint. Unit tests sit beside the code as `*.spec.ts` (`bun run test`), integration tests in a module's `specs/` folder as `*.integration.spec.ts` (`bun run test:integration`), e2e tests are in `test/` as `*.e2e-spec.ts` (`bun run test:e2e`). The last two need Docker running: Testcontainers starts a throwaway PostgreSQL, Redis and Mailpit for the run (`test/containers/`), so no test reads `.env` or the Compose services.

Three skills in `apps/api/.claude/skills/` apply to this app only and load once a file under `apps/api/` is read or edited: `write-unit-tests` (pure logic, no mocks), `write-integration-tests` (real Nest DI and database, mocks only at the client of a third-party service) and `architecture-module-conventions` (module layout, naming, layering).
