---
name: write-unit-tests
description: 'Use when writing or changing a unit test in apps/api (the NestJS server): the user asks for a "unit test", a "spec", or you are about to create an apps/api `*.spec.ts` for code that touches no database, no queue, no HTTP call, no third-party service (GitHub, Google, Discord…), no filesystem and no real clock. Sets the contract: zero mocks, zero external dependency, the pure logic only, every input shape the callers really send.'
---

# write-unit-tests

Unit tests of `apps/api` prove the **internal logic** of one unit of code (pure function, stateless
class, parser, formatter, builder, mapper, stateless pipe or guard predicate) for **every context it
is used in**, not only the case that brought you there.

If the code under test needs an external dependency, **it is not a unit test**: it is an
integration test, follow the `write-integration-tests` skill instead.

Read `apps/api/AGENTS.md` first: the API is ESM (imports go through the `@/` alias and end in `.ts`), tests run on
**Vitest** with `globals: true` (`describe`, `it`, `expect` need no import), and unit specs sit
**beside the code** as `<unit>.spec.ts` under `src/` (`vitest.config.ts` includes `src/**/*.spec.ts`).

## 1. What a unit test is here

A unit test:

1. **Instantiates the function or class directly** (`new HealthController().live()`, `parseCron('…')`).
2. **Touches no external resource**: no database, no queue, no HTTP (no `fetch`, no service SDK), no
   filesystem, no system clock. A date is acceptable only when the function receives it as a
   parameter.
3. **Uses no mock, stub, spy or fake**: no `vi.fn()`, no `vi.mock(...)`, no `vi.spyOn(...)`, no
   `as any` object standing in for a dependency, no in-memory replacement.
4. **Builds its own synthetic inputs**: arrays, nested objects, boundary values. Domain DTOs and
   models only when their own validation logic is what is under test.
5. **Covers the logic, not one use case**: when the unit is called from ten places, the spec covers
   the input shapes those ten callers really send.

## 2. When it is an integration test instead

At least one of these is true → it is an integration test, use `write-integration-tests`:

- the code depends on a repository, a service, a Nest module, an HTTP client or an adapter of a
  third-party service (GitHub, Google, Discord, an OAuth provider…);
- the code reads or writes the database, a queue or a cache;
- the code waits for an answer from an outside service, or uses a real timer;
- the test would need `Test.createTestingModule(...)` with real providers.

**Never write a "unit" test that mocks five dependencies to pretend it isolates something.** If you
feel the need to stub X, either the code is not unit-testable (extract the pure logic into a helper,
see the `architecture-module-conventions` skill) or the unit under test is somewhere else.

## 3. Rules

### 3.1 Zero mock, zero stub, zero fake

Forbidden in a unit spec:

```ts
const repo = { findById: vi.fn(async () => fakeArea) };
const service = new AreaService(repo as any);

vi.mock('@/areas/services/github.client.ts', () => ({ … }));

vi.spyOn(clock, 'now').mockReturnValue(0);
```

### 3.2 One unit = one spec file, named after the unit

The spec is named after the unit, never after the use case that motivated it.

- `cron-expression.helper.spec.ts` tests the helper in general.
- not `cron-expression.github-trigger.spec.ts`: GitHub is a use case, not the unit.

### 3.3 Test the logic, not the use case

This is the most violated rule. A validation pipe used by every DTO of the API, tested only with
`CreateAreaDto`, proves nothing about UUID params, `@Type(() => Number)` query params, enums,
arrays of primitives, nested arrays of objects, unknown properties under `forbidNonWhitelisted`, or
the nominal path. For a shared unit, **declare synthetic DTOs or inputs in the spec's test helpers**, one
per branch of the code.

### 3.4 Helpers beside the spec

Test-only helpers carry a name that says so, so nobody mistakes them for production code (a
`<thing>.helper.ts` is a production pure-function helper, see `architecture-module-conventions`):

- a neighbouring `<unit>.test-helper.ts` when there are few of them;
- a `test-helpers/` folder beside the spec when there are several.

Production code never imports a test helper, and no test helper is copy-pasted between specs.

### 3.5 Multi-context = non-regression

For every conditional branch (`if`, `switch`, `?:`, `??`, `try/catch`): one test proving it is
taken, one proving it is not taken when it must not be.

For every input shape the unit must handle, one test: flat object, nested object (1 level, 2+
levels), array of primitives, array of objects, array of nested objects, boundary values (`null`,
`undefined`, `''`, `0`, `-0`, `NaN`, `Infinity`, empty array), malformed input (wrong type, wrong
format), and always the valid nominal input.

### 3.6 The assertion states the intended behavior

An expected value is derived from the specification, never copied from what the code printed
(`.claude/rules/testing/fix-process-test-vert-qui-verrouille-un-defaut-et-fake-trop-deterministe.md`).
Test names describe the behavior in plain English, with no ticket or requirement id.

## 4. Procedure

1. **Qualify the unit.** Read the code. If it depends on a repository, a service, an HTTP client or
   a `db`, stop and propose either extracting the pure logic or writing an integration test.
2. **List its responsibilities**: "X takes Y, does Z, returns W". One responsibility = one
   `describe`.
3. **Find every caller** (`grep -rn "<unit name>" apps/api/src`) and list the distinct input shapes
   they send. Those shapes are the contexts to cover.
4. **Build synthetic inputs** that exercise one thing at a time.
5. **Write the spec**, one independent `it(...)` per scenario.
6. **Run it**, then the API gates, and read their real output:

```bash
bunx turbo run test --filter=@area/api
bunx turbo run typecheck --filter=@area/api
bunx turbo run lint --filter=@area/api
```

(One file while iterating: `bunx vitest run src/<path>.spec.ts` from `apps/api`.)

### Checklist before "done"

- [ ] No `vi.fn`, `vi.mock`, `vi.spyOn`, stub object or `as any` standing in for a dependency
- [ ] No database, network, filesystem or real clock access
- [ ] Test helpers in `test-helpers/` or a neighbouring `<unit>.test-helper.ts`
- [ ] At least one test per conditional branch, taken and not taken
- [ ] Synthetic inputs, unless a domain DTO's own validation is under test
- [ ] Every input shape sent by the real callers is covered
- [ ] Expected values come from the specification, not from the observed output
- [ ] Test, typecheck and lint of `@area/api` green, with their output read

## 5. Antipatterns

- **The test that only proves my use case**: a shared pipe tested with today's DTO only. It lets
  through every regression that hits other DTOs and breaks for the wrong reason when that DTO
  changes.
- **The test that isolates with stubs**: `new AreaService(repoStub as any, …)`. It proves nothing
  about the real behavior; write an integration test or extract the pure logic.
- **The test that falls back on domain constants**: a parser tested only with the known service
  names, never with `null`, `''`, an unexpected casing or an unknown value.
- **The helper copied into every spec**: used twice → move it to `test-helpers/`.

## 6. Example layout

```
apps/api/src/areas/services/helpers/
├── trigger-schedule.helper.ts
├── trigger-schedule.helper.spec.ts
└── test-helpers/
    └── synthetic-schedules.test-helper.ts
```

```ts
import { nextRunAt } from '@/areas/services/helpers/trigger-schedule.helper.ts';
import { everyFiveMinutes, monthlyOnThe31st } from '@/areas/services/helpers/test-helpers/synthetic-schedules.test-helper.ts';

describe('nextRunAt', () => {
  describe('valid schedules', () => {
    it('returns the next slot after the reference date', () => { … });
    it('skips months that have no 31st', () => { … });
  });

  describe('boundaries', () => {
    it('returns the same date when it falls exactly on a slot and inclusive is set', () => { … });
    it('throws on an empty expression', () => { … });
    it('throws on an unknown field', () => { … });
  });
});
```

## 7. Report

When asked to write a unit test for X: confirm X is unit-testable (or stop and propose the
alternative), list the contexts to cover in ten lines at most, write the helpers then the spec, run
the gates, and report the number of tests, the contexts covered and the helpers created.
