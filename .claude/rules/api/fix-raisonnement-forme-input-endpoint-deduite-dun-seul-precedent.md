---
paths:
  - 'apps/api/**'
---

# RULE: The shape of an input (including "no body at all") is a product decision to VERIFY or RAISE as a question, never to deduce from a single prior endpoint presented as settled

## Context

EPI-94, `POST /partner-applications/:id/approve`. In plan mode, my plan stated as a
settled decision: "Approve has no request body (matching the ticket, and the existing
no-payload `POST`/`@CurrentUser()`-only pattern used by `payment-token`'s `issue()`)". The
only evidence behind this choice was **one** other `POST` endpoint in the repo without a body — not
a reading of the business need of the feature in progress. The user rejected the plan at
`ExitPlanMode`: "The route should probably take a body with a 'reason' mandatory text,
that will be reported in `partner_review` table."

## Mistake made

Having presented "no body" as an already-settled technical decision in the final plan,
when it was a hypothesis based on a sample of size 1
(`payment-token.issue()`), without ever raising it as an open question nor checking that the
business need (an approval decision that feeds an audit table) didn't
precisely call for a `reason` — that is, exactly the kind of data an audit row
exists to carry.

## Root cause

Generalizing a shape convention ("`POST`s in this repo have no body") from
a single example, exactly the mechanism that
`fix-raisonnement-convention-derivee-d-un-seul-echantillon.md` documents for ticket
formats — here applied to the shape of an HTTP request rather than a text template. The
signal was nonetheless present in the code already read during exploration:
`PartnerApplication.reason` exists, is `NOT NULL`, and is fed by no
existing write path — a mandatory field with no producer is a question that must be raised,
not a detail to set aside.

## Rule to apply

1. **The shape of an HTTP input (including the absence of a body) is a product choice**, on the same
   footing as an HTTP status choice or a payload schema — not a simple style
   convention to copy from the last endpoint written. Before locking it into a plan, verify
   that it serves the business need of THIS feature, not merely that it resembles
   another route in the repo.
2. **A mandatory field (`NOT NULL`) with no existing write path is a signal to
   handle explicitly**, never to work around silently (here: injecting a constant, or
   making the column nullable) without first considering that the field exists precisely
   to receive the data that the feature in progress is about to produce.
3. **When an input-shape decision rests on a single precedent in the repo and has
   no source in the expressed need (ticket, spec), present it as an
   open option in the plan** (or via `AskUserQuestion`), never as an established fact
   in the Design decisions section. The test: "if I remove this sentence, does the reader of the
   plan know there was a choice to make?" If not, the decision was made in their
   place without them knowing.
4. Complements `fix-raisonnement-convention-derivee-d-un-seul-echantillon.md` (which covers
   text/document templates) and
   `fix-process-defaut-visible-jamais-classe-mineur-ni-descope-seul.md` (which covers
   trade-offs that leave a defect behind them): this one specifically covers the shape
   of an API contract deduced from a single precedent and presented as settled.

## Example

- ❌ **Before (incorrect)**: "Approve has no request body (matching the ticket, and the
  existing no-payload `POST`/`@CurrentUser()`-only pattern used by `payment-token`'s
  `issue()`)." — presented as established fact in the final plan, when `reason: text NOT
NULL` on `PartnerApplication` had no write path and was precisely awaiting
  this data.
- ✅ **After (correct)**: "The only other `POST` in the repo has no body, but
  `PartnerApplication.reason` is `NOT NULL` and nothing feeds it today — two
  options: (a) no body, we inject a constant or make the column nullable; (b)
  the request carries a mandatory `reason`, consistent with the table's audit role.
  Which do you want?"
