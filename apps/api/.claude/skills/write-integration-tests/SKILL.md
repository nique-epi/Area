---
name: write-integration-tests
description: 'Use when writing or changing an integration test in apps/api (the NestJS server): the user asks for an "integration test", or the code under test touches the database, a queue or cache, a third-party service (GitHub, Google, Discord, an OAuth provider…), the filesystem, or orchestrates several services (an AREA trigger running its reaction, an OAuth connection, a hook). Sets the contract: real Nest DI through the production module, real managed dependencies, fixtures for every entity, no mock of an internal class, a mock only at the adapter of a third-party service, and a sandbox over a mock when the service offers one.'
---

# write-integration-tests

An integration test of `apps/api` proves that a **complete business scenario** works end to end
through the **real database** and the **real internal classes**, mocking **only** the out-of-process
dependencies we do not control (the third-party services AREA talks to).

Conceptual source: Vladimir Khorikov, _Unit Testing: Principles, Practices and Patterns_, chapters
8, 9 and 10.

- Cover the **longest happy path** through every out-of-process dependency, then the edge cases a
  unit test cannot reach.
- Spend the effort on **logic that can fail**: state transitions of an AREA, the trigger → reaction
  chain, idempotency of a hook received twice, database constraints, side effects over several
  tables, races. A service that does `repo.create()` needs no dedicated integration test: the
  scenario that uses it covers it.
- **Managed dependencies** (our database, our queue or cache if any) are used **as they are**.
- **Unmanaged dependencies** (GitHub, Google, Discord, Spotify, any OAuth provider or webhook
  sender) are mocked at our adapter, **or** hit through their official sandbox when one exists.

If the code has no external dependency and the logic is purely internal, it is a unit test: follow
the `write-unit-tests` skill.

Read `apps/api/AGENTS.md` first (ESM, `.ts` imports through the `@/` alias, Vitest with `vi.fn()`).

## 0. The harness

`bun run test:integration` (from `apps/api`, or `bunx turbo run test:integration --filter=@area/api`)
runs every `src/**/*.integration.spec.ts` with `vitest.config.integration.ts`. Docker must be
running: nothing else is needed, no `.env` and no Compose service.

- **Disposable containers** (`test/containers/global-setup.ts`): Testcontainers starts PostgreSQL,
  Redis and Mailpit once for the run, applies the real migrations (`bun run db:deploy`) to the empty
  database, and stops them at the end. `test/containers/env.setup.ts` puts their addresses in
  `process.env` (`DATABASE_URL`, `REDIS_URL`, `SMTP_HOST`, `SMTP_PORT`) before each spec file, so
  the production modules connect to them unchanged. The e2e suite (`test/**/*.e2e-spec.ts`,
  `bun run test:e2e`) uses the same containers setup.
- **Isolation: truncate, one file at a time.** Writes are really committed, so a spec can test
  constraints, concurrency and what the worker reads from another connection. The spec calls
  `truncateDatabase(prisma)` (`@test/support/database.ts`) in `beforeEach`, then creates its data.
  The integration config sets `fileParallelism: false`: two files never share the database at the
  same time.
- **The queue** is not emptied by `truncateDatabase`: a spec that uses a queue empties it in
  `beforeEach` (`queue.obliterate({ force: true })`).
- **Emails** are really sent over SMTP to Mailpit. A spec reads them with `lastEmailTo(address)`
  and `verificationPath(address)` (`@test/support/mailbox.ts`); the SMTP client is never replaced.
- The unit config (`vitest.config.ts`) excludes `*.integration.spec.ts`: `bun run test` needs no
  Docker.

## 1. What an integration test is here

An integration test:

1. Empties the database in `beforeEach` (`truncateDatabase`), so it starts from a known state.
2. Creates **all** its data through **fixtures** (`*.fixture.ts`): never a manual `INSERT` in the
   spec, never a stubbed `findById` that shortcuts the database.
3. Wires the chain through `Test.createTestingModule({ imports: [DatabaseModule, SomeModule] })`:
   the **real production module**, the real Nest DI. Never `new XxxService(...)` by hand.
4. Covers the longest happy path first, then the edge cases.
5. Checks the final **state in the database**, read independently of the input, not only the value
   the method returned.

It is an integration test when **at least one** of these is true: the code reads or writes the
database (even through an injected repository), orchestrates several internal services, relies on a
transaction for atomicity, talks to a queue, a cache or a third-party service, or depends on a
database constraint.

## 2. Classify every out-of-process dependency

### Managed: use as is

A dependency is **managed** when only our application reaches it: our database, and our queue or
cache if one is added. Never mock it, never replace it with SQLite or an in-memory fake, never
hide it behind an `IDatabase` abstraction made for tests.

The queue: use the real queue to enqueue and assert the job is there, call the processor's handler
directly to run the job, and empty the queue in `beforeEach` (`truncateDatabase` does not touch
Redis). Start the worker only in a spec whose subject is the worker itself.

### Unmanaged: mock at the edge, or sandbox

A dependency is **unmanaged** when other systems observe its effects: the services an AREA acts on
and the providers that authenticate users.

| Dependency                                             | Default                                                             |
| ------------------------------------------------------ | ------------------------------------------------------------------- |
| Third-party service APIs (GitHub, Google, Discord, …)  | Mock our client of that service                                     |
| OAuth providers (token exchange, refresh, user info)   | Mock our client of that provider                                    |
| The SMTP relay                                         | No mock: the Mailpit container receives the email, the spec reads it |
| A service with an official sandbox or test mode        | **Ask the user**: sandbox or mock for this spec                     |
| Incoming webhooks (a service calling one of our hooks) | No mock: send the payload to our handler, signed as the sender does |

**Ask before mocking a dependency that has a sandbox**: "The scenario X calls <service>, which has
an official test mode. For this spec: real sandbox (real contract, slower, needs network and test
credentials) or a mock of our adapter (fast, deterministic, does not check the real payload
shape)?" Wait for the answer.

**Mock at the edge** (Khorikov ch. 9): mock the **last class of our code** that talks to the
service (`GithubClient`), never a class above it (`AreaRunner` because it calls `GithubClient`):
the closer to the edge, the more real code runs.

**Only mock types you own**: never `vi.mock('octokit')` or `vi.mock('googleapis')`. Go through our
adapter; if it does not exist yet, create it (see the `architecture-module-conventions` skill).

A mocked adapter keeps the **risky properties** of the real service: it can fail, time out, return
a rate-limit error, and returns values that vary between calls when the real one does
(`.claude/rules/testing/fix-process-test-vert-qui-verrouille-un-defaut-et-fake-trop-deterministe.md`).

## 3. Rules

### 3.1 The real Nest execution context

```ts
import { Test, type TestingModule } from '@nestjs/testing';
import { AreasModule } from '@/areas/areas.module.ts';
import { AreasService } from '@/areas/services/areas.service.ts';
import { DatabaseModule, PrismaService } from '@/database/index.ts';
import { truncateDatabase } from '@test/support/database.ts';

let moduleRef: TestingModule;
let areas: AreasService;

beforeAll(async () => {
  moduleRef = await Test.createTestingModule({
    imports: [DatabaseModule, AreasModule],
  }).compile();
  areas = moduleRef.get(AreasService);
});

beforeEach(async () => {
  await truncateDatabase(moduleRef.get(PrismaService));
});

afterAll(async () => {
  await moduleRef?.close();
});
```

Importing the production module tests its wiring too: a missing export, a broken import or a new
constructor dependency shows up in the spec, without touching it.

Forbidden in an integration spec:

```ts
const repo = new AreaRepo(db);
const service = new AreasService(repo);

const usersStub = { findById: vi.fn(async () => fakeUser) };

const noopMonitor = new Proxy({}, { get: () => vi.fn() });

await db.execute(sql`INSERT INTO area (id) VALUES (...)`);

vi.mock('octokit', () => ({ … }));
```

### 3.2 The only allowed override: an unmanaged adapter

```ts
moduleRef = await Test.createTestingModule({
  imports: [DatabaseModule, AreasModule],
})
  .overrideProvider(GithubClient)
  .useValue(github)
  .compile();
```

`.overrideProvider(...)` is reserved for adapters of unmanaged dependencies without a usable
sandbox. Never for a monitor or logger, a business service or a repository.

### 3.3 One fixture per entity

Each entity has its own fixture, a static class beside the spec or the model (Object Mother,
Khorikov ch. 10):

```ts
export class AreaFixture {
  static async create(db: Database, overrides: Partial<NewArea> = {}): Promise<Area> {
    const ownerId = overrides.ownerId ?? (await UserFixture.create(db)).id;
    return insertArea(db, { name: `Area ${uid()}`, enabled: true, ownerId, ...overrides });
  }
}
```

- `create(db, overrides?)` returns the created entity; unique fields use `uid()`.
- It creates its missing foreign-key parents itself.
- No teardown: the next `truncateDatabase` cleans up. A fixture that creates something outside the database (a
  sandbox resource) has an explicit `cleanup` called in `afterEach`.
- A fixture may call another fixture, **never a business service**. When a test needs the side
  effect of a service (a user with a connected service), that is a helper local to the spec that
  combines fixtures and services.
- A fixture that misses an override you need is **extended**, not bypassed with an insert.

### 3.4 Happy path first, then the edge cases that can break

```ts
describe('AREA execution', () => {
  describe('happy path', () => {
    it('runs the reaction once when the trigger fires and records the run', async () => { … });
  });

  describe('edge cases', () => {
    it('does not run a disabled area', async () => { … });
    it('runs the reaction once when the same event is received twice', async () => { … });
    it('records a failed run and keeps the area enabled when the reaction service answers 5xx', async () => { … });
  });
});
```

- One happy-path test that crosses every out-of-process dependency of the scenario.
- One edge-case test per alternative path a unit test cannot prove (database constraint,
  idempotency, race, failure of a service).
- A precondition that throws immediately (fail fast) needs no dedicated integration test.
- High value: state transitions, idempotency, constraints, multi-table side effects, reproducible
  races. Low value: a simple read, a `return this.repo.create(dto)`, a trivial mapping (covered
  transitively).

### 3.5 Independent assertions

Re-read the database through the repository; do not trust the method's output, and never assert
the value you just passed in:

```ts
await areas.create(user.id, { name: 'Star to Discord' });
const stored = await areaRepo.findByOwner(user.id);
expect(stored).toHaveLength(1);
expect(stored[0].enabled).toBe(true);
```

Assert derived values (default status, created parents, counters) rather than echoed inputs.

### 3.6 Check the calls to every mocked adapter: presence and absence

```ts
expect(discord.sendMessage).toHaveBeenCalledTimes(1);
expect(discord.sendMessage).toHaveBeenCalledWith(expect.objectContaining({ channelId: 'channel-1' }));
expect(github.createIssue).not.toHaveBeenCalled();
```

### 3.7 One act per test

One call to the system under test per test. No `try/catch` that swallows an error
(`await expect(...).rejects.toThrow(...)`), no `if` in a test (two cases = two tests). Test names
describe the behavior in plain English, with no ticket id, and no comment inside the test body
(`.claude/rules/code-style/fix-format-commentaires-anglais-minimal-sans-tickets.md`).

## 4. Procedure

1. **Read the scenario's code**: controller, service, hook handler, processor.
2. **List and classify its out-of-process dependencies** (managed / unmanaged). For each unmanaged
   one with a sandbox, ask the user before writing.
3. **Inventory the fixtures**: for each entity, `find apps/api/src -name "<entity>.fixture.ts"`.
   Create or extend the missing ones first.
4. **Build the testing module** from the production module, override only the unmanaged adapters.
5. **Write** the happy path, then the edge cases, then the races if relevant.
6. **Assert in layers**: returned value, state of the main entities, state of the related
   entities, calls to the mocked adapters (presence and absence).
7. **Run** the spec and the API gates, and read their real output:

```bash
bunx turbo run lint typecheck test test:integration test:e2e --filter=@area/api
```

A failure caused by our code is fixed now. A failure on files we did not touch is reported to the
user with the proof it existed before, not fixed silently in this change.

### Checklist before "done"

- [ ] Every entity created through a fixture, no manual insert in the spec
- [ ] Production module through `Test.createTestingModule`, no `new XxxService(...)`, no stub of an
      internal service, repository or monitor
- [ ] `.overrideProvider` only for unmanaged adapters; sandbox vs mock validated by the user when a
      sandbox exists
- [ ] Database emptied in `beforeEach` with `truncateDatabase`, queues emptied too, module closed
      in `afterAll`
- [ ] One happy path crossing every out-of-process dependency, edge cases on what can break
- [ ] Assertions read the database independently of the input
- [ ] Presence and absence checked on every mocked adapter
- [ ] Spec, test, typecheck and lint of `@area/api` green, with their output read

## 5. Report

When asked for an integration test of X: list the out-of-process dependencies and their class, ask
the sandbox questions, list the fixtures to create or extend, give a plan of ten lines at most
(happy path, edge cases, fixtures, mocked adapters), write it, run the gates, and report the
number of tests, the scenarios covered, the fixtures created and which adapters were mocked.
