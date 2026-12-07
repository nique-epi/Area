---
paths:
  - 'apps/web/**'
  - 'apps/mobile/**'
  - 'apps/api/**'
---

# RULE: Every app imports through its aliases — never a relative path

## Context

On the next-intl PR of the web client (ARE-74), `src/i18n/request.ts` loaded the translations with
``import(`../../messages/${locale}.json`)`` and its routing with `./routing`; the tests climbed three
folders (`../../../messages/en.json`) and the layouts imported `../globals.css`. The user refused
these paths. Both clients declare `"@/*": ["./src/*"]` in their `tsconfig.json`, and the mobile
client already imported only through it.

## Mistake made

Wrote every new import as a relative path, including dynamic imports, CSS imports and the import
of a test's own page, while the alias existed in the app.

## Root cause

Relative paths are what the library examples show (next-intl writes `../../messages/`), and a file
next to the one being written is reached with `./` by reflex. The `messages/` folder also sat
outside `src/`, where the alias cannot reach it.

## Rule to apply

1. **In `apps/web` and `apps/mobile`, every import of a file of the app goes through `@/`**:
   static, dynamic (``import(`@/messages/${locale}.json`)``), side-effect (`import '@/app/globals.css'`),
   type-only, and a test's import of the module it tests (`@/app/[locale]/page`).
2. **A file the code imports lives under `src/`**, so the alias reaches it: translations, JSON data,
   styles. Move it there rather than climbing out with `../`.
3. **Copy a library example's imports onto the alias**: `../../messages/` in the docs becomes
   `@/messages/` in the app.
4. **Before committing, list the relative imports of the branch**; this must print nothing:

   ```bash
   git grep -n -E "from '\.\.?/|import\(['\`]\.\.?/|^import '\.\.?/" -- apps/web/src apps/mobile/src
   ```

   Calibrated on the ARE-74 branch before the fix (commit `f6da682`): it printed the twelve imports
   of the seven files, CSS imports included, and nothing after it.

### The API follows the same rule, with three aliases

PR #23 was asked to drop its relative imports in review, while the API skill still said imports were
relative. The team made the clients' rule the rule of the API too.

1. **In `apps/api`, every import of a file of the app goes through an alias declared in
   `apps/api/tsconfig.json`**, and keeps its `.ts` extension:
   - `@/` for `src/`: `import { PrismaService } from '@/database/index.ts';`, also inside a module;
   - `@generated/` for the Prisma client, which Prisma writes outside `src/`
     (`@generated/prisma/client.ts`, imported only by a module's `models/` file, `src/database/`
     and the tests);
   - `@test/` for the e2e helpers under `test/` (`@test/support/smtp-capture.ts`);
   - `@package.json` for the app's own `package.json` (its version in the OpenAPI document, its
     dependencies in `scripts/build.ts`).
2. **`bun run lint` refuses a relative import** in `src/`, `test/` and `scripts/`
   (`no-restricted-imports`, in `apps/api/eslint.config.mjs`).
3. **A guard written on a path pattern is checked against the alias form too.** The Prisma guard
   matched `**/generated/prisma/**`, which `@generated/prisma/client.ts` does not match: a service
   importing the client through the alias passed the lint until `@generated/prisma/**` was added.
4. **Before committing, list the relative imports of the API**; this must print nothing:

   ```bash
   git grep -n -E "from '\.\.?/|import\(['\`]\.\.?/|^import '\.\.?/" -- apps/api/src apps/api/test apps/api/scripts
   ```

   Calibrated on `aafa24b` (the `main` the conversion was merged with): it printed the 95 imports
   of the 44 files, and nothing after the conversion.

## Example

- ❌ **Before (incorrect)**: `import { routing } from './routing';` and
  ``messages: (await import(`../../messages/${locale}.json`)).default``, with `messages/` beside `src/`.
- ✅ **After (correct)**: `import { routing } from '@/i18n/routing';` and
  ``messages: (await import(`@/messages/${locale}.json`)).default``, with the files in `src/messages/`.
