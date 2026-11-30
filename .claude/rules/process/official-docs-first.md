# RULE: Before any code change, consult the official documentation of the framework involved

## Objective

AREA's code relies on frameworks and third-party service APIs that move fast
(server framework, web framework, mobile framework, OAuth2 providers, the APIs
of each connected service…). The model's memory is dated and can be wrong
about an API, a convention, or a folder structure. The official documentation is
the authority: read it **before** writing, not after a mistake.

## When to apply it

Before creating, modifying, or moving code, as soon as the work touches a
framework or library:

- **File organization**: folder structure, module breakdown, naming,
  co-location.
- **Architecture**: modules, dependency injection, layers, routing, state
  management, data fetching, server vs. client components.
- **Framework API**: decorators, hooks, widgets, config options, CLI,
  generators.
- **Config and tooling**: build files, linter and formatter config,
  `compose.yml`, Dockerfiles, CI workflows.

A trivial change that uses no framework API (renaming a variable, fixing a typo)
is exempt.

## Where the docs are, per app

Each app's `AGENTS.md` (imported by its `CLAUDE.md`) says where its docs live:

- `apps/api` (NestJS, ESM, Vitest): https://docs.nestjs.com/llms.txt indexes one markdown page
  per chapter;
- `apps/web` (Next.js): the guides shipped in `node_modules/next/dist/docs/`, resolved from
  `apps/web`;
- `apps/mobile` (Expo): `https://docs.expo.dev/versions/v<major>.0.0/` for the major version
  of `expo` in `apps/mobile/package.json` (index: https://docs.expo.dev/llms.txt).

## Procedure

1. **Identify the framework and its real version** from the repository
   (the app's `package.json` and the root `bun.lock`), not from memory.
2. **Find the official docs matching that version** (WebFetch / WebSearch on
   the official domain of the framework, or the developer docs of the third-party
   service for an action/reaction: OAuth scopes, endpoints, rate limits, webhooks). An unofficial source (blog,
   StackOverflow) isn't enough.
3. **Read the relevant section**: best practices, recommended structure, the
   page for the API being used. Not just a search result's title.
4. **Cross-check against the existing code**: if the repository diverges from
   the official docs, flag it (cf. `fix-process-rework-incoherences-preexistantes.md`)
   instead of copying the divergence.
5. **State what was consulted** in the response: framework, version, URL of
   the page read. A reader must be able to verify it.
6. **If the docs are unreachable or silent on the point**, say so explicitly
   and flag that the choice rests on an assumption, rather than presenting
   memory as fact.

## Priority

- The official docs outrank the model's memory and other projects' habits.
- Project decisions (`CLAUDE.md`, other `.claude/rules/`) outrank the
  official docs when they deliberately restrict it. A deliberate deviation is
  documented, never inferred.
- Architecture skills sometimes describe a different stack: verify against the
  real code (cf. `fix-raisonnement-ne-pas-halluciner-contenu-fichier.md`).

## Example

- ❌ **Before (incorrect)**: adding a server module, an OAuth flow, or a
  web/mobile screen by reproducing a "usual" structure from memory, without having opened
  the docs.
- ✅ **After (correct)**: read the framework's official guide at the
  repository's version, derive the recommended structure and API from it, then
  write the code citing the page consulted.
