# RULE: Lay out the CONTEXT before the deliverable — never a summary that assumes as given something never discussed in THIS conversation

## Context

First message of a conversation: a frontend report saying that `PartyResponseDto`
doesn't carry the identity of an outing's creator. I replied with a six-section
plan, dense with `file:line`, class names, and verdicts ("I'm changing this from
the frontend's recommendation", "pre-existing N+1"), without ever saying up front: which screen we're
talking about, what the user sees on screen today, what the backend sends
today, and what this breaks for the end user.

Reaction: "you're giving me a fucking summary I can't understand because you don't give any
context". This is the second time in the same conversation that a deliverable has gone too
far into the reasoning.

## Mistake made

Having written for a reader who would have my stack of tool calls in mind. The fifteen
files I had just read gave me the context; the reader had read none of them.
Each `party.repo.ts:14` was a **conclusion delivered without its premise**.

## Root cause

Confusion between **what I established** and **what the reader knows**. A plan is
structured by the solution; it must be **introduced by the problem**. And the context
of a topic isn't conveyed through a file reference: it's said in a plain sentence.

Aggravating factor: technical density **imitates** rigor. The more precise a deliverable
is, the more grounded it appears — and the less readable it is for someone without the map. An
unreadable deliverable cannot be validated, so it's worthless, regardless of the
quality of the work behind it.

## Rule to apply

1. **Every deliverable — plan, report, review, summary, PR description — opens with a
   2-to-5-line context reminder**, whenever the topic has NOT been discussed
   previously **in this conversation**. This reminder answers: what are we talking about, where it
   happens (screen / endpoint / module), what the current state is, what's wrong, and for whom.
2. **The criterion is the conversation, not the repo.** A fact that's "obvious in the code" is not
   a given: if I discovered it in a tool call this turn, the user hasn't
   read it. A fact discussed three messages up, on the other hand, is a given.
3. **Context is stated in plain language, not in references.** `party-response.dto.ts:120` is
   not context, it's **evidence**. Evidence comes AFTER the statement, never in its place.
4. **Name actors and surfaces in plain terms**: "the 'Your outing' screen in the
   participation tab", not "`PartyHubScreen`". The class name in parentheses if useful.
5. **A disagreement or a correction gets contextualized twice**: recall what the other party
   claimed, then what I measured. "I'm changing this from the frontend's recommendation" without restating the
   recommendation is unreadable.
6. **Re-read test before sending**: does a reader who has seen none of my tool calls
   understand the first paragraph? If not, the deliverable starts too far into the
   reasoning — I step back a level and rewrite the opening.
7. Complements `fix-raisonnement-neutre-en-prod-et-benefique-en-test-nommer-l-axe.md`: that one
   covers "two true statements that contradict each other for lack of naming the axis"; this one
   covers "true statements the reader doesn't have the premise for".

## Example

- ❌ **Before (incorrect)**: "`PartyResponseDto` only has `organizerId: string`
  (party-response.dto.ts:120). `coOrganizers` is properly hydrated. I'm renaming
  `CoOrganizerResponseDto` → `OrganizerResponseDto`…"
- ✅ **After (correct)**: "**The problem.** On an outing's page in the app, the line
  under the title is supposed to say who's organizing it. It never displays anything. The backend sends
  the full identity of co-organizers (username, avatar) but, for the creator of the
  outing, only their ID — no username, no avatar. The app has had the field ready for
  months, it always arrives empty, so the name stays blank. The measured detail is further below."
