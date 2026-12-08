# RULE: An implementation plan shows all the code, explains each block simply, and leaves the on-screen test to the user

Why: the user validates the plan on the code they will read, not on a description of it — and they are the one who tests it in the running app.

## Rule

1. **All added or modified code appears in the plan**, file by file: signatures, bodies, doc comments, imports, tests. Only unchanged code may be summarized (`// … unchanged`), never new code.
2. **Every code section follows this template, in this order:**
   - **Why.** — one to three plain sentences, no jargon: the need, not the mechanics.
   - **What we do.** — as short as the why: the change itself.
   - **What it does.** — the resulting behavior.
   - **How it is used.** — an example of a caller, in code, with the real names: what a reader writes to use the new class, function, route, constant or component. Where the plan itself holds the caller, say where (the section and the line) instead of repeating it. A caller that is not part of the change is marked as an illustration, and the plan says which code does call the feature today.
   - the code block;
   - **Reading the code, symbol by symbol.** — for each function, what it returns (a truth table for a boolean); for each identifier not declared in the block, where it comes from (file:line, who provides it, who reads it).
3. **The on-screen check is a procedure for the user, except on mobile.** The plan does not include driving the app, a browser or an emulator to observe it: it delivers a table *action → expected on screen (or in the response) → expected in the logs*, and the PR waits for the user's validation. The agent keeps lint, typecheck, build, format check and the tests. Exception: the user explicitly asks the agent to run and observe the app. A mobile change is the other exception: the agent runs the table itself on the Android emulator before announcing it ready, and that run replaces the user's procedure; the PR still waits for the user's review (`mobile/fix-process-agent-tests-the-app-on-the-emulator.md`).
4. **An API behavior the code relies on is cited with its source** (installed sources of the dependency, official documentation of the pinned version, developer docs of the third-party service), in the plan as in the code.
5. **Every new feature has its usage example, with no exception for "internal" ones**: a constant, a DTO, an exception, a helper. The example shows the call in its context (who calls it, with what), is formatted by the project's formatter like the rest of the plan's code, and uses names that exist in the plan or the repository. A feature that nothing calls yet says so: "no caller in this change; the tests call it".
6. **Every name the plan relies on comes from the code, not from the issue**: table and column names, routes, signatures, file paths are read in the code and cited (`file:line`). A name copied from the issue and not checked is an assumption, and the plan says so.
7. **The plan is the final one.** What the user validates is what gets implemented. Exploration of the code happens before the plan is written, never after its validation.

### The code of a plan went through the tools, and a prediction is called a prediction

1. **Code shown in a plan is formatted by the project's formatter, not wrapped by hand**: write it to a scratch file, run the formatter on it as if it were at its future path (from the repository root, so the project's config applies), and paste the result. A line wrapped by counting columns is not a formatted line.
   Feed the code on standard input, naming its future path, so the config of the folder it will live in applies: from the repository root, `bunx biome format --stdin-file-path=apps/web/src/<file>.ts < <scratch file>` for web and mobile; from `apps/api`, `bunx prettier --stdin-filepath src/<file>.ts < <scratch file>` for the API. Given as an argument, a file outside the repository is formatted with the defaults of its own folder, not the project's.
2. **Say which formatter version produced it**, and whether it is the version the CI runs.
3. **"These tests will fail without the fix" is a prediction until it is run.** Write it as one in the plan, then report the measured list, including the tests that did not behave as predicted and why.

### A plan starts from how the industry solves the problem

1. **Before designing the solution, search the web for how the industry already solves the same problem**: the reference documentation of the library or the protocol, the engineering write-ups and talks of studios and engines (automation platforms, webhooks and polling, OAuth2 flows, job queues), the RFCs and standards, and mature open source projects that faced it. Run several searches, not one, and read the sources rather than their snippets.
2. **The plan opens with a "How the industry does it" section**, before the code: the two to four established approaches found, each with its source (link, title, author), what it costs and where it is used. Then the approach retained and why it fits this project, or why the plan departs from the common practice.
3. **A plan never presents a homemade design as the only option** when an established one exists: an approach that no source supports is stated as such, with the reason no known practice fits.
4. **What a source says is quoted apart from what I conclude from it**, and its qualifiers are kept (`fix-process-instrument-before-reasoning-docs-are-truth.md`, point 6).

## Example

- ❌ **Before (wrong)**: "add `isReady()` to `Lobby`" with no code, a "Why" made of six technical bullets, and a section "check by launching two clients".
- ✅ **After (right)**: the full code of `isReady()`; "Why: the server needs a rule that says when a game may start"; "What we do: add `isReady()` to `Lobby`"; a reading that says what it returns and where `players_` and `minimumPlayers` come from; a table of checks the user runs in the game (action → expected on screen → expected in the server log).
- ❌ **Before (wrong)**: a section with the code of `WorldStateFilter` and its truth table, and nothing showing the client calling it before it applies a state.
- ✅ **After (right)**: the same section with "How it is used": the four lines of the client that decode, ask `accept(state.tick)`, then apply, marked as an illustration because the client screen that receives states is another issue.
- ❌ **Before (wrong)**: a plan for hiding the network latency of the player's ship designs its own correction scheme from scratch, and the user learns from a review that client-side prediction with server reconciliation is the established answer.
- ✅ **After (right)**: the plan opens with "How the industry does it": client-side prediction and server reconciliation, entity interpolation and lag compensation, each with its source (Gabriel Gambetta's *Fast-Paced Multiplayer*, Valve's *Source Multiplayer Networking*, Glenn Fiedler's *Gaffer On Games*), then the approach kept for R-Type and why.
