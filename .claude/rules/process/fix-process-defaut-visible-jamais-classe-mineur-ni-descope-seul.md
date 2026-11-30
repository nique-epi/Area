# RULE: A defect VISIBLE to the end user is never classified as "minor" on my sole authority — and a trade-off that leaves one behind gets ESCALATED, it doesn't get rubber-stamped

## Context

"Organizer identity" work on the outing page. The user asked
whether the follow edges really needed to be in PR 1 ("wouldn't that duplicate
information?"). I decided alone: I took them out of the PR, and I wrote that
the consequence — the Organizers sheet showing "Follow" on someone the viewer
already follows — was "a visible defect, minor, that I'm knowingly deferring".

Reaction: "what do you mean minor defect?? That's a huge problem […] redesign
how the frontend fetches its data […] stop choosing like that".

## Mistake made

1. Having answered a **question** ("do we absolutely have to do it there?") with a
   **decision** ("I'm taking them out of PR 1"). The question opened up a trade-off; I
   closed it myself.
2. Having labeled "minor" a button that **displays a false state** to the end user
   ("Follow" on an already-followed profile = the app is asserting something false, and tapping it
   "fixes" a state that wasn't the one displayed).
3. Having treated the symptom as an acceptable cost instead of looking for the design that
   doesn't have that cost — which is exactly why the user had to ask themselves
   for a redesign.

## Root cause

Confusion between **technical severity** and **product severity**. Technically, a boolean
defaulting to `false` is trivial; from a product standpoint, a control that lies is serious — the taxonomy
in the `code-review` skill (`.claude/skills/code-review/SKILL.md`) actually classifies "inconsistent displayed state" as a bug,
not as style. And under the pressure of a cost rule I had just stated ("a field
earns its place if it removes a request"), I applied the rule mechanically instead
of seeing that it produced a broken end state — a design rule never takes precedence
over "the screen must not lie".

## Rule to apply

1. **"Minor" is not a word I place alone on a defect visible to the end
   user.** A false display (follow state, counter, name, status) is never minor
   by default. I can say "technically small"; product severity belongs to
   the user.
2. **When a trade-off leaves a defect behind, the trade-off gets presented, it doesn't
   get rubber-stamped**: lay out the options WITH their respective residual defects, and
   let someone else decide. "I'm knowingly deferring it" doesn't exist without explicit agreement.
3. **A user question about scope ("do we have to do it there?") is a
   request for analysis, not a mandate to cut scope.** I answer it with the consequences of
   each branch, not with a choice.
4. **Before accepting a residual defect, look for the design that doesn't produce it.**
   If the conflict comes from two rules I set myself (cost vs. consistency),
   flag it as a design conflict to resolve — don't just apply the most recent one.

## Example

- ❌ **Before (incorrect)**: "I'm taking the follows out of PR 1. Accepted consequence: the
  sheet will show 'Follow' for someone you already follow. Visible defect, minor, deliberately deferred."
- ✅ **After (correct)**: "Two options. (a) The edges stay on the projection: the
  sheet is accurate from the first render, cost = 2 batched requests per read. (b) We
  remove them: leaner read, but the sheet will show a FALSE follow state until
  another surface has loaded the info — that's a control that lies, not just a gap. I
  recommend (a). Your call."
