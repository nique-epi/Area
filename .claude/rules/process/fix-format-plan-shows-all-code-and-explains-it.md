# RULE: An implementation plan shows all the code, explains each block simply, and leaves the manual check to the user

## Context

The user validates a plan on the code they will read, not on a description of it, and they are the one who
checks the result on the running app. Copied from the R-Type and Novra projects' rule of the same name; it holds
whatever the stack of AREA ends up being.

## Mistake made

A plan that says "add `isReady()` to `Lobby`" with no code, a "Why" made of six technical bullets, and a section
"check by launching two clients": the user cannot validate what they cannot read, and the agent ends up driving
the app to observe it instead of leaving that check to them.

## Rule to apply

1. **All added or modified code appears in the plan**, file by file: signatures, bodies, doc comments, imports,
   tests. Only unchanged code may be summarized (`// … unchanged`), never new code.
2. **Every code section follows this template, in this order:**
   - **Why.** One to three plain sentences, no jargon: the need, not the mechanics.
   - **What we do.** As short as the why: the change itself.
   - **What it does.** The resulting behavior.
   - **How it is used.** An example of a caller, in code, with the real names: what a reader writes to use the new
     function, route, DTO, constant or widget. Where the plan itself holds the caller, say where (section and line)
     instead of repeating it. A caller that is not part of the change is marked as an illustration, and the plan says
     which code calls the feature today. A feature that nothing calls yet says so: "no caller in this change; the
     tests call it".
   - the code block;
   - **Reading the code, symbol by symbol.** For each function, what it returns (a truth table for a boolean); for
     each identifier not declared in the block, where it comes from (file:line, who provides it, who reads it).
3. **The manual check is a procedure for the user.** The plan does not include driving the app, a browser or an
   emulator to observe it: it delivers a table _action → expected on screen (or in the response) → expected in the
   logs_, and the PR waits for the user's validation. The agent keeps lint, typecheck, build, `format:check`, the
   unit tests and e2e tests. Exception: the user explicitly asks the agent to run and observe the app.
4. **Every name the plan relies on comes from the code, not from the issue**: table and column names, routes,
   signatures, file paths are read in the code and cited (`file:line`). A name copied from the issue and not
   checked is an assumption, and the plan says so.
5. **An API behavior the code relies on is cited with its source** (installed package sources, official
   documentation of the pinned version), in the plan as in the code.
6. **Code shown in a plan went through the tools, and a prediction is called a prediction.** Format it with
   the project's formatter (run on the future path) instead of wrapping lines by hand, and say which
   formatter version produced it. "These tests will fail without the fix" is a prediction until it is run: write it
   as one, then report the measured result.
7. **The plan is the final one.** What the user validates is what gets implemented. Exploration of the code happens
   before the plan is written, never after its validation.

## Example

- ❌ **Before (incorrect)**: "add `isReady()` to `Lobby`" with no code, a "Why" of six technical bullets, and a
  section "check by launching two clients".
- ✅ **After (correct)**: the full code of `isReady()`; "Why: the server needs a rule that says when a game may
  start"; "What we do: add `isReady()` to `Lobby`"; "How it is used": the caller's lines; a reading that says what it
  returns and where `players` and `minimumPlayers` come from; a table of checks the user runs (action → expected →
  expected in the server log).
