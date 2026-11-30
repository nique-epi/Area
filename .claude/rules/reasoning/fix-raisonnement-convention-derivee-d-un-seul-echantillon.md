# RULE: A convention is derived from a REPRESENTATIVE sample (≥ 3, including the most recent) — never from a single example

## Context

The user asked me to create a Linear issue "following what's already in place with the
other issues," then to push a template from it. I listed the 25 existing issues
(titles, labels, priorities, statuses) — so I did have the overview — then opened
**two** full descriptions: YNO-123 and YNO-128. YNO-128 was just one sentence. So I
modeled the format on **YNO-123** alone:

```
## Scope backend
## Critères d'acceptation (backend)
```

and I wrote both issue YNO-130 and the "Template" document on that basis. The user
corrected me: "that doesn't match this format at all," giving the real one:
`User Story` ("As a…, I want…, so that…") + `Critères d'acceptation` + `Notes`.

Reopening YNO-120, YNO-111, and YNO-116 afterward, it was clear: all three carry
`## User story` (or `## Symptôme` for a bug) then `## Critères d'acceptation`.
**YNO-123 is the SUBTASK variant** — a child of YNO-120, which doesn't repeat the
parent's user story. So I had taken the exception for the rule, and had carved it into
a template meant to be authoritative.

## Mistake made

Derived a **canonical format** — then a **prescriptive template** — from a single
sample, without checking that it was representative. Aggravating: the template was
pushed to Linear as a "source of truth," so the mistake was going to propagate to every
following issue, human-written ones included.

Second aggravating factor: I wrote in the document "it describes what's already in
place (YNO-105 → YNO-130), it doesn't invent it" — a claim of broad coverage backed by
**one** reading. The reassuring phrasing masked the weakness of the measurement, both
for the user and for me.

## Root cause

Confusion between **having seen the list** and **having read the content**. The
metadata (titles, labels, statuses) was indeed sampled across 25 items; the **body** of
the issues, however, was sampled on only 1. I transferred the confidence of the first
sample to the second.

And I didn't look for the corpus's structure before generalizing: a **parent** issue
and a **subtask** issue don't share the same template. Landing on a subtask and making
it the norm ignores that the corpus has classes. A sample of 1 can never reveal that
several classes exist — by construction.

## Rule to apply

1. **Before codifying a convention (template, rule, generator, brief), read at least
   THREE complete instances**, including the most recent, and check that they converge.
   If they diverge, the divergence _is_ the information: look for the class (parent vs
   subtask, feature vs bug, old vs new) before writing anything.
2. **An isolated instance that differs from the others is treated as a VARIANT to
   understand, never as the norm.** Explicitly ask: "what, in this item, makes it
   different?" — most of the time the answer is structural.
3. **When the user clearly has a format in mind** ("follow what's already in place"),
   **ask** them or **show the retained skeleton before applying it at scale**, rather
   than inferring it and pushing it as a reference. The cost of a question is zero; the
   cost of a false template turned into authority is paid by everyone.
4. **Never write a coverage claim that hasn't been measured.** "Derived from YNO-105 →
   YNO-130" requires having read that range. Otherwise, write what was actually done:
   "derived from YNO-111, YNO-116, and YNO-120."
5. Corollary of neighboring rules: `fix-raisonnement-ne-pas-halluciner-contenu-fichier.md`
   covers "I didn't read it"; `fix-raisonnement-invariant-delegue-doit-etre-calcule.md`
   covers "I read it and analyzed it correctly, but paraphrased it wrong"; this one
   covers **"I read ONE case and generalized it."**

## Example

- ❌ **Before (incorrect)**: I open YNO-123, see `## Scope backend` +
  `## Critères d'acceptation (backend)`, and turn it into the official template pushed
  to Linear. (YNO-123 is a subtask: the exception.)
- ✅ **After (correct)**: I open YNO-120, YNO-111, and YNO-116 → all three carry
  `## User story` (or `## Symptôme`) + `## Critères d'acceptation` → that's the norm;
  YNO-123 is explained as the **subtask variant** and documented as such in the
  template, in its place.
