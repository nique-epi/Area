---
paths:
  - 'apps/api/**'
---

# RULE: BUSINESS config = typed constants in code (the module's constants file), NEVER in the env

## Context

While planning Phase 4 (PULL feed), the placeholder scoring needed 6 weighting parameters
(weights `w_geo/w_time/w_eng/w_cap/w_social` + an imminence horizon). The generated plan (which I
presented/endorsed) put them in **the env**: `FEED_W_*` + `FEED_IMMINENCE_HORIZON_S` added to
`src/config/env/env.schema.ts` (Zod) + `.env.example`, read through `ConfigService`. The user
corrected: "env is garbage, a business config must live in the constants config".

## Mistake made

Having treated **business/product tuning** (the weights of a ranking algorithm) as
**infra/deployment config**, by putting it in the env. That:
- pollutes an `env.schema.ts` that until then was strictly infra (PORT / DB_* / R2_*) with domain
  parameters;
- makes the tuning *stringly-typed*, scattered, invisible to code review and not versioned like
  code;
- ignores the repo's convention: domain constants live in `<module>/constants/<module>.constants.ts`
  (cf. `media/asset/constants/media.constants.ts` → `export const MAX_VIDEO_BYTES = …`).

## Root cause

Blind application of the "12-factor: config in env" reflex to parameters that do not belong
there. The env is for what **varies per deployment** or is **secret** (URLs, ports, credentials,
secrets). The weights/thresholds/horizons of an algorithm are a **product decision**, identical on
every environment, which must go through **code review** — not an ops knob that can be changed
outside review.

## Rule to apply

1. **All BUSINESS/product config (weights, thresholds, horizons, ratios, algorithm tuning,
   functional caps) = typed constants in CODE**, in a constants file of the module that owns them
   (follow the server's convention once set; in Yuno it was
   `<module>/constants/<module>.constants.ts` with `export const SCREAMING_SNAKE = …` + a doc
   comment "tune via these constants"). Prefer a type that **forces completeness** (e.g.
   `Record<TermName, number>`) so that adding a case breaks compilation until the constant is
   updated.
2. **The server's environment schema (the env validation, e.g. `env.schema.ts`) stays strictly
   INFRA / DEPLOYMENT / SECRETS**: `NODE_ENV`, `PORT`, `DB_*`, OAuth client ids/secrets, API keys,
   etc. A domain parameter is **never** added to it.
3. Sorting criterion: "does it change from one deployment to another / is it a secret?" → yes =
   env; "is it a product decision, identical everywhere, that must be reviewed?" → no = code
   constant.
4. If a hot setting (without redeploy) is really required, it is an **explicit decision** (a config
   table in the DB / a feature-flag service), not a default slide into the env.

## Example

- ❌ **Before (incorrect)**: `env.schema.ts` += `FEED_W_GEO: z.coerce.number().default(1.0)` …
  `FEED_IMMINENCE_HORIZON_S`, read through `ConfigService.get('FEED_W_GEO')`.
- ✅ **After (correct)**: `src/modules/discovery/matching/scoring/constants/scoring.constants.ts`
  → `export const FEED_SCORING_WEIGHTS: Record<FeedTermName, number> = { proximity: 1.0, … };`
  `export const FEED_IMMINENCE_HORIZON_SECONDS = 48 * 60 * 60;` — `env.schema.ts` untouched.
  Bonus: when RANK-01 adds the `affinity` term, a key is added to the typed constant (the `Record`
  forces completeness) — zero change of mechanism, zero new env var.
