# @area/api-client

The client the web and mobile apps call the AREA API with. [orval](https://orval.dev) generates it
from the API's OpenAPI document; only `src/api-fetch.ts` and `src/index.ts` are written by hand.

| Path               | Content                                          | Written by                           |
| ------------------ | ------------------------------------------------ | ------------------------------------ |
| `openapi.json`     | The API's OpenAPI document                       | `apps/api/scripts/export-openapi.ts` |
| `src/generated/`   | One function per route, one type per DTO         | orval (`orval.config.ts`)            |
| `src/api-fetch.ts` | `apiFetch`, which every generated function calls | by hand                              |
| `src/index.ts`     | The package's entry point                        | by hand                              |

## Regenerate

From the repository root, after any change to a route or a DTO of the API:

```bash
bun run api-client:generate
```

Commit `openapi.json` and `src/generated/` with the change. The API CI regenerates the client and
fails if the result differs from what is committed.

## Use

Each app sets the API address once, before its first call, then imports from its own file:
`apps/web/src/lib/api-client.ts` and `apps/mobile/src/core/network/api-client.ts`.

```ts
import { healthLive } from '@/lib/api-client';

const response = await healthLive();
if (response.status === 200) {
  console.log(response.data.status);
}
```

A generated function returns `{ data, status, headers }` and never throws on an HTTP error
status: the caller branches on `status`. It throws `ApiBaseUrlNotSetError` when
`setApiBaseUrl` was never called.

## Why `ajv` is a dev dependency

The repository installs with Bun's hoisted linker (`bunfig.toml`). Without `ajv` 8 declared here,
`ajv-draft-04`, which orval pulls in, is hoisted next to the `ajv` 6 that ESLint uses, and
`orval` fails with `Cannot find module 'ajv/dist/core'`. Declaring `ajv` 8 hoists it to the root;
ESLint keeps its own `ajv` 6.
