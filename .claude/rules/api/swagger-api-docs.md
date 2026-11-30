---
paths:
  - 'apps/api/**'
---

# RULE: Every added or modified API route is documented in the Swagger (OpenAPI) docs, in the same change

## Objective

The web and mobile clients only talk to `apps/api` through its REST API, so they read its
OpenAPI document as the contract. A route or a field missing from it is a defect: the client
guesses the shape from the controller code. (Rule taken from the Novra project, also NestJS.)

## Setup

`@nestjs/swagger` is not installed yet: the only controller is `health/`. The PR that adds the
first business route also sets it up:

- add it with `bun add @nestjs/swagger` from `apps/api` (one `bun.lock` at the root), and read
  the OpenAPI chapter of the NestJS docs at the installed version first (index:
  https://docs.nestjs.com/llms.txt, cf. `apps/api/AGENTS.md`);
- build the document in a dedicated file (e.g. `apps/api/src/docs/setup-api-docs.ts`) called
  from `main.ts`, and serve Swagger UI at a path recorded in this rule once chosen;
- record here whether the docs are exposed in production or only outside it.

## Rule to apply

1. **Every controller route** carries, from `@nestjs/swagger`:
   - `@ApiTags('<resource>')` on the controller (same name as its Bruno folder);
   - `@ApiOperation({ summary })` on the route, one short line;
   - the success response (`@ApiOkResponse`, `@ApiCreatedResponse`…) with `type: <ResponseDto>`
     (`[Dto]` for a list);
   - one decorator per error status the route can really return (`@ApiBadRequestResponse`,
     `@ApiUnauthorizedResponse`, `@ApiNotFoundResponse`, `@ApiConflictResponse`…), with a
     `description` that states the body shape when it is not the default one;
   - `@ApiBearerAuth()` (or the matching security decorator) on the controller of every
     protected route.
2. **Every request and response DTO property** has `@ApiProperty()` or `@ApiPropertyOptional()`,
   unless the Nest CLI plugin is enabled in `nest-cli.json` (it is not today, and the API is
   built by `bun scripts/build.ts`, not by `nest build`: check the plugin actually runs before
   relying on it). An undecorated property is silently missing from the schema (an empty
   object). Nullable fields use `type: X, nullable: true`; dates use `format: 'date-time'`;
   enums use `enum` and `enumName`; nested DTOs and arrays use `type: Dto` / `type: [Dto]`;
   constraints (`minLength`, `minimum`…) mirror the validation.
3. **Documentation matches the code, not the issue.** Status codes and shapes are read from the
   controller, the service and the exception filters.
4. **`GET /about.json`** is documented like any other route: its response DTO describes
   `client.host`, `server.current_time` and `server.services[]` with their actions and
   reactions, as the subject defines them.
5. **Check before finishing**: start the API (`bunx turbo run dev --filter=@area/api`) and open
   the Swagger UI, or grep the route and DTO files you touched for missing `@Api*` decorators.
   Add the docs change to the same commit as the route.
6. Documented routes also keep their Bruno file (see `bruno-api-tests.md`): both are part of
   "done".

## Example

- ❌ **Before (incorrect)**: a new `GET /areas` route returning `AreaResponseDto[]`, whose
  properties have no decorator → Swagger shows an empty schema and no auth lock.
- ✅ **After (correct)**: `@ApiTags('areas')`, `@ApiBearerAuth()`, `@ApiOperation`,
  `@ApiOkResponse({ type: [AreaResponseDto] })`, `@ApiUnauthorizedResponse`, and `@ApiProperty`
  on every DTO property.
