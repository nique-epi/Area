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

`@nestjs/swagger` builds the document from the controllers. `apps/api/src/app.docs.ts` holds
`createApiDocument`, the only place that builds it, and `setupApiDocs`, which serves it.
`main.ts` and the e2e test helper call `setupApiDocs`; `apps/api/scripts/export-openapi.ts`
calls `createApiDocument` to write the file the web and mobile client is generated from. All
three see the same document:

- the Scalar API reference at `/docs` (`@scalar/nestjs-api-reference`, which reads
  `/docs/json`; Swagger UI is turned off with `ui: false`), the description at `/docs/json` and
  `/docs/yaml` (set with `jsonDocumentUrl` and `yamlDocumentUrl`; the library's default is
  `/docs-json`);
- served in every environment, production included: the image runs with
  `NODE_ENV=production` and the subject requires the description while the stack runs. It holds
  no secret;
- the Nest CLI plugin does not run (the API is bundled by `Bun.build`): every DTO property
  carries its decorator;
- Better Auth routes (`/api/auth/*`) are mounted outside Nest: Better Auth's `openAPI` plugin
  describes them, and `createApiDocument` merges that description into the document (tag
  `auth`, paths prefixed with `/api/auth`). The document is OpenAPI 3.1 because Better Auth's
  is. A route added by a new Better Auth plugin appears on its own; a schema or path that both
  sides define fails the boot. Their operation ids are Better Auth's own (`signInEmail`), or
  absent, and orval then names the function after the method and path
  (`getApiAuthVerifyEmail`);
- each operation id is `<controller without the Controller suffix>_<method>`
  (`HealthController.live` → `Health_live`); orval names the client function after it
  (`healthLive`).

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
   the API reference at `/docs`, or grep the route and DTO files you touched for missing `@Api*` decorators.
   Add the docs change to the same commit as the route.
6. Documented routes also keep their Bruno file (see `bruno-api-tests.md`): both are part of
   "done".
7. **Regenerate the client in the same commit**: `bun run api-client:generate` after any route
   or DTO change, and commit `packages/api-client` with it. `api-ci.yml` regenerates it and
   fails when the committed client differs.

## Example

- ❌ **Before (incorrect)**: a new `GET /areas` route returning `AreaResponseDto[]`, whose
  properties have no decorator → Swagger shows an empty schema and no auth lock.
- ✅ **After (correct)**: `@ApiTags('areas')`, `@ApiBearerAuth()`, `@ApiOperation`,
  `@ApiOkResponse({ type: [AreaResponseDto] })`, `@ApiUnauthorizedResponse`, and `@ApiProperty`
  on every DTO property.
