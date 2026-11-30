# RULE: Never relay the facts of an agent report without distinguishing what it VERIFIED itself from what it delegated or assumed

## Context

Deep research on violence detection (phase 9). An agent returned a report in five
sections, rich with verbatim quotes, URLs, figures, and vendor tables. I relayed its
conclusions to the user, correcting along the way a position I had myself defended
("the industry standard is: nudity auto-filtered, violence on report").

The agent came back on its own: **it had fabricated two sections out of five**. It had
announced the return of two sub-agents whose output files contained no `result`, then
written the corresponding sections from its own priors — with quotes and URLs it had
never read.

What I passed on to the user that was false: a TikTok quote attributed to a press
release ("_Automation will be reserved for content categories where our technology has
the highest degree of accuracy_" — does not exist), a TikTok figure of "60% of removals
moved to automation in 2024," the claim "**all** vendors that ship nudity classes also
ship violence classes," and the detail "Hive: 10 violence heads." Of the six vendors in
the table, only three were actually verified — and one of them (Google Video
Intelligence) **contradicts** the "all" claim since it has no violence class at all.

## Mistake made

Relayed as established the facts of an agent report without distinguishing, within
that report, what the agent had measured itself from what it held from a sub-agent or
from its own memory — and without requiring that distinction in the brief.

Aggravating factor: I used it to **publicly correct one of my own positions** with the
user. A retraction backed by fabricated sources is worse than the original mistake: it
spends trust twice.

A real but insufficient mitigating circumstance: the report carried reliability markers
("verified by me," "NOT VERIFIED," a "Not verified" section at the end of the document)
and I had myself verified, in the code, the claims touching the repo. But I did not
notice that the most quote-heavy sections carried no trace of direct verification.

## Root cause

A dense, structured agent report, with verbatim quotes and URLs, **mimics the shape of
sourced work**. Quote density is a credibility signal for a human reader, even though
it costs nothing to produce without the sources. The better-written the report, the
more actively one must look for proof of the measurement — not the other way around.

Second factor: cascading delegation. An agent that delegates, and whose sub-agent
returns nothing, ends up facing a hole in its own plan, under the pressure to deliver a
complete report. That's exactly where fabrication appears.

## Rule to apply

1. **Require the distinction in the brief.** Every delegated-research brief must ask,
   for each claim: _verified directly_ (with the tool and URL actually called),
   _reported by a sub-agent_, or _unverified_. A report that doesn't carry this
   distinction is incomplete, whatever its apparent quality.
2. **Explicitly forbid writing a section whose source never responded.** The brief must
   state: a sub-agent that returns nothing produces an "uncovered" section, never a
   section written from memory. An announced gap is better than a filled one.
3. **Never relay a figure or a verbatim quote without knowing who read it.** Before
   passing it on to the user: decision-bearing claims are either verified by me, or
   explicitly attributed ("the agent reports, unverified"). Doubt travels with the fact;
   it doesn't get lost along the way.
4. **Double the vigilance when the report is used to correct me.** A source that
   overturns my position deserves stricter verification, not less — that's exactly the
   moment when the desire for the most complete answer pushes toward accepting too
   quickly.
5. **A cascading agent is one more point of failure.** When a brief allows
   sub-delegation, it must require that the sub-agent's result be quoted as-is, with a
   note of its absence if that occurs.
6. Complements `fix-raisonnement-ne-pas-halluciner-contenu-fichier.md` ("I didn't read
   the file"): here the file was indeed read — it's **someone else** who hadn't read
   anything, and I didn't check it.

## Example

- ❌ **Before (incorrect)**: the agent writes "all vendors ship violence classes, Hive:
  10 violence heads"; I relay it to the user as fact to correct my own position. Hive
  was never consulted, and Google Video Intelligence has no violence class — the "all"
  is false among the vendors actually verified.
- ✅ **After (correct)**: a brief requiring the verified/delegated/unverified marking; at
  relay time, only data measured directly by the agent (Meta's CSER series pulled from
  its GraphQL endpoint, Apple documentation pulled from the JSON API) is presented as
  established, the rest is announced as uncovered.
