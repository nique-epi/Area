---
paths:
  - 'mobile/**'
---

# RULE: The mobile client is organized FEATURE-FIRST — code is grouped by what it does for the user, then by role inside the feature

## Context

Before the first screens of the mobile client land, the project decided on a feature-first
architecture (same decision as the Novra project, whose Flutter rule this one is adapted from):
the folder a file lives in answers "which part of the product is this?" before "what kind of
class is this?". Without a written layout, the first features would each invent their own
structure, and a layer-first tree (`screens/`, `models/`, `services/` at the top level) would
scatter one feature across five folders.

The mobile framework is not chosen yet. The layout below is written against the source root of
the mobile client (`lib/` in Flutter, the app package in Kotlin, `src/` in React Native…): once
the framework is chosen, replace `<src>` with the real path and adapt the file-naming convention
to the framework's official style guide (cf. `process/official-docs-first.md`).

## Mistake to prevent

- Grouping by technical layer at the top level (`screens/`, `widgets/`, `services/`, `models/`),
  so that touching "create an AREA" means editing files in four unrelated folders.
- Dumping everything a feature needs into one flat folder, with no role subfolders.
- Features importing each other's internals, which turns the tree into a tangle with no ownership.
- Business logic in the client: the mobile client displays and forwards, every rule lives in the
  server (cf. `reasoning/fix-raisonnement-verifier-la-repartition-client-backend.md`). A `domain/`
  folder holds client-side models and view rules, never a decision the server must take.

## Rule to apply

1. **Layout of `<src>`:**

   ```
   <src>/
   ├── main               # entry point only: starts the app, no logic
   ├── app/               # app shell: root component, navigation/routing, app-wide theme wiring
   ├── core/              # code shared by several features (see point 5)
   │   ├── network/       # HTTP client for the AREA server, auth token handling, server URL setting
   │   ├── theme/         # design tokens: colors, typography, spacing
   │   ├── ui/            # shared components
   │   └── utils/
   └── features/
       └── <feature>/     # auth, services, areas, profile, settings, …
           ├── data/          # API clients, repositories, DTOs
           ├── domain/        # client-side models (only when there is something to hold)
           └── presentation/  # screens/, components/, and the state holders that drive them
   ```

2. **A feature is named after a product concept** of AREA (`auth`, `services`, `areas`,
   `profile`, `settings`), consistent with the server resource of the same name. Never after a
   framework type (`screens`, `forms`) or a single screen.
3. **Inside a feature, every file lives in a subfolder named after its ROLE.** Create `domain/`
   only when it holds something; a feature that just displays server data may have `data/` and
   `presentation/` only. Don't create empty role folders in advance.
4. **Dependency direction:** `presentation → domain → data`, and every feature may depend on
   `core/`. `core/` never imports from `features/`, and `app/` is the only place that wires
   features together.
5. **A feature never imports another feature's internals.** If `areas` needs something from
   `services`, either expose it through that feature's public entry file, or, when two or more
   features use it, move it to `core/`. Promote to `core/` on the second real user, not before.
6. **Tests mirror `<src>`:** the test of `features/areas/data/area_repository` lives at
   `<test root>/features/areas/data/area_repository_test` (suffix per the framework's convention).
7. **State management is not decided yet.** Don't add a state-management library on your own
   authority: pick it with the user, record it in this rule, then apply it the same way in every
   feature.
8. **Platform folders stay as they are** (`android/`, generated build files): no app code outside
   `<src>`.

## Example

- ❌ **Before (incorrect)**: `screens/create_area_screen`, `models/area`, `services/area_service`,
  `widgets/area_card`.
- ✅ **After (correct)**: `features/areas/presentation/screens/create_area_screen`,
  `features/areas/presentation/components/area_card`, `features/areas/data/area_repository`,
  `features/areas/data/area_dto`, with the test at
  `<test root>/features/areas/data/area_repository_test`.
