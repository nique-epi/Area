# RULE: An orchestrator agent launches its sub-agents in BLOCKING mode — otherwise it hands back before their results and nothing wakes it up

## Rule to apply

1. **Every orchestrator brief imposes `run_in_background: false`** on each sub-agent launch, or the
   explicit order: "only hand back with the consolidated report in hand; if a sub-agent is still
   running, you are not done". Both, preferably.
2. **An orchestrator that hands back without its deliverable has failed** — treat its result as a
   progress report, never as a consolidation, and do not relay the raw reports of its children as
   if they had been checked (cf. `fix-process-relayer-un-rapport-d-agent-sans-distinguer-le-verifie.md`).
3. **Before delegating an orchestration, check that the orchestrator can be relaunched**
   (`ToolSearch select:SendMessage`). Without that tool, two-level orchestration has no safety net:
   prefer then to launch the sub-agents yourself and consolidate yourself.
4. When the failure has happened: do the checking step yourself, **in the code**, finding by
   finding, and tell the user.

## Example

- ❌ **Before (incorrect)**: brief "launch 3 Sonnet sub-agents, check their reports, consolidate" → the orchestrator launches in the background, reads on its side, hands back "I'm waiting for the reports" — and never wakes up.
- ✅ **After (correct)**: brief "launch each sub-agent with `run_in_background: false`; you only hand back with the consolidated report" → the orchestrator blocks on each child, checks, consolidates, hands back.
