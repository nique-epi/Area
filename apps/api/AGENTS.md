# AGENTS.md

This app's version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation, with a markdown page per chapter.

Nest's packages are ESM only, and this project is ESM too: relative imports end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`), and tests run on Vitest, so mocks are `vi.fn()`, not `jest.fn()`.

Bun runs the app (`bun run dev`, `bun run build`); Node only runs Vitest and ESLint. Unit tests sit beside the code as `*.spec.ts` (`bun run test`), e2e tests are in `test/` as `*.e2e-spec.ts` (`bun run test:e2e`).
