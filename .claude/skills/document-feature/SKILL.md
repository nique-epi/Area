---
name: document-feature
description: 'Writes or updates the AREA documentation (the Starlight site in apps/docs, the reference files in docs/, the README) for a feature, in the house style, with clear colored diagrams. Use it whenever a feature is finished, before committing it or opening its pull request, as soon as the change adds or modifies something another developer uses or must respect (a route, a module, a job, a table, a named constant, a folder, a command, a Compose service), and whenever someone asks to document, explain, draw, diagram or write a page about part of the project, even if they never say "docs" or "Starlight".'
---

# Documenting a feature

The site (`apps/docs`, deployed to <https://nique-epi.github.io/area/> by `docs-ci.yml`) is read by the team and by the Epitech jury. It stays worth reading only if every page sounds like the same author and states what the code really does. This skill puts a finished feature on the right pages, in the style of the pages already merged (`overview.mdx`, `server.mdx`, `project-layout.md`), draws what needs drawing, and checks that the site still builds.

The reader to write for: a developer who will use the feature tomorrow without opening its code.

The site shows the tools this skill names, rendered: `apps/docs/src/content/docs/writing-documentation.mdx`. Read it once before the first page.

## 1. Learn what the feature does, from the code

Read, in this order:

1. The diff of the branch: `git diff origin/main...HEAD`, or the files the user names.
2. The tests of the feature. They state the guarantees (ordering, edge cases, errors) more precisely than the implementation.
3. The code itself: the one-line doc comments, the constants and their values, the module the folder belongs to.
4. The Linear issue or the pull request description, for the intent only.

Document what the code does on this branch, not what the issue hopes for. A page that promises more than the code sends a teammate debugging the wrong layer. A behavior is written down only once its call site was read: a declared queue that nothing fills queues nothing.

## 2. Decide what needs documenting

Document anything another developer will call, configure or have to respect: a route, a module, a job or a queue, a table or a column, a named constant that carries meaning (a limit, a delay, a port), a behavior visible from outside (ordering, timing, errors), a new folder, a command or an option, a Compose service, an environment variable.

Skip a refactor that changes no behavior, a private helper, a test-only change, a rename. Say so in one line with the reason.

Then look for what the feature made false. List the names of what it replaces or changes (the old route, the words that described it, a "Not yet written" row, a "planned" step of a diagram, a removed constant) and search every page for each of them:

```bash
git grep -n -i -e '<word>' -- apps/docs/src/content docs README.md
```

The pages the feature is about are never the whole list. Every hit that describes the old behavior is rewritten in the same change.

## 3. Choose the place

Each page serves one need, after Diátaxis (<https://diataxis.fr/>): explanation to understand, reference to look up, how-to to get something done. A page that mixes them serves neither.

| The reader wants to… | Kind | Where | Update it when the feature… |
|---|---|---|---|
| See the whole project | Explanation | `overview.mdx` | adds a part, changes who talks to whom, or makes a "planned" step exist |
| Know what a subsystem has and where to change it | Explanation | the subsystem page: `server.mdx` today; `web.mdx` and `mobile.mdx` once their first feature lands | adds or changes anything in that subsystem (almost always) |
| Find a folder | Explanation | `project-layout.md` | creates a folder, or changes what one may hold |
| Look up a route, a limit, a table | Reference | `docs/api/<topic>.md`, `docs/database/` (`schema.dbml` and its README) | adds or changes a route's contract, or a migration |
| Know why a decision was taken | Decision record | `docs/adr/<number>-<slug>.md` | settles a choice between real alternatives |
| Install, run or check the project | How-to | the root `README.md` | changes a command, an option, a requirement or a Compose service |
| Learn to write a page | Explanation | `writing-documentation.mdx` | adds a diagram component or changes the palette |

Pages of the site live in `apps/docs/src/content/docs/`. A new page also gets its entry in the `sidebar` of `apps/docs/astro.config.mjs`.

A fact is written in one place and linked from the others: two copies drift apart within a month. The subsystem page says what exists and how to use it; the reason for a choice between alternatives goes to an ADR, which the page links. An accepted ADR is never rewritten: a new decision gets a new record that supersedes it.

Internal links carry the site base and the anchor: `/area/server/#a-workflow-run`. The build checks them. A link to a file of the repository is the full GitHub URL: `https://github.com/nique-epi/area/blob/main/<path>`.

## 4. Write in the house style

### Voice

- English, American spelling (`behavior`, `center`), like the code and the rules.
- Describe the code in the present tense and the active voice. Address the reader as "you" only to guide them: "This page tells you where to look", a "You want to…" table.
- Say plainly what exists and what does not: "Not yet written", "is planned". Planned behavior is never written in the present tense as if it worked; a rule the code will have to follow is written with "must".
- No em dash: a colon, a semicolon or a new sentence. No Linear identifier and no pull request number on the site; an ADR may name its issue.
- A condition comes before the instruction it limits.

### One concept, one short section

A concept takes a paragraph or a few bullets: about 50 to 200 words. Match the length of the neighboring sections, then cut every sentence the reader would not miss.

Every sentence carries a fact a teammate can rely on: what it does, in which unit, what it guarantees, what happens at the edge, what it never does. The why of a design is told through its consequence, introduced by "so". From `server.mdx`:

> The job identifier is the run identifier, so a job delivered again takes back its run instead of creating a second one.

The page is not an API reference: the files in `docs/api/` are. Leave out each parameter of each route and each field of each payload.

When using the thing is clearer shown than told, add one short code example (under 15 lines) with real names.

### Names, values, units

- A sentence names a thing by what it does: "the worker consumes the queue", not "`ExecuteRunProcessor` consumes `RUNS_QUEUE`". A reader who does not know the code must follow the paragraph.
- Backticks are for what the reader types or searches as is: a command, a route, a value, a decorator, a table name. Two per paragraph at most; a paragraph that needs more is a table.
- On a subsystem page, file paths live in the closing table "Where to intervene" and nowhere else: no path in a heading, in the running text, in a box of a diagram or in another table. One exception: the folder of the subsystem, once, in the opening sentence.
- The other pages name a folder or a file only where it is the subject: `project-layout.md` is the map of the repository, `overview.mdx` names the folder of each part, `writing-documentation.mdx` says where a page and its tools live.
- A sequence diagram may name the methods called (`enqueue`, `execute`), since it shows calls. Its participants, its description, the text and the table under it use the roles ("Runs service").
- A value is given as its value ("7 days", "port 8080"), without the name of the constant that holds it.
- Every quantity has its unit: milliseconds, requests per minute, days.
- One word per thing, the one of the Vocabulary table of `overview.mdx`: service, Action, REAction, workflow, run. The code and the database say `workflow`; "AREA" names the product and, for a user, a workflow.

### Provisional values

A value that is expected to change is marked **provisional** in bold, with what will revise it and what code must do until then.

### Structure

- Headings name the concept, without a class or a file: `## A workflow run`. The page title is the only first-level heading (it comes from the frontmatter); then `##` and `###`, no level skipped. Sentence case.
- Tables for parallel facts: a state table (Part, State), a "Where to intervene" table (You want to…, Look at), a comparison table.
- A rejected option gets one paragraph starting with "Alternative considered:", saying why it is simpler and why it loses.
- A page that uses a component is an `.mdx` file; a page without one stays `.md`.

### Pages about structure are maps

A layout or architecture page names the coarse folders, what each holds, what it never holds, and where to look: a role in one sentence, an invariant, a tree one or two levels deep. No list of every class, no table of fifty cases. One worked example of a convention beats a table of every rule.

## 5. Draw what needs drawing

Read `references/diagrams.md` before drawing: it holds the palette, the choice of the diagram, the copy-paste blocks and the checks. The short version:

1. A diagram answers one question, written in the sentence just above it. No diagram is better than a confusing one.
2. Seven boxes at most, one to four words each, every arrow in the same direction and labeled with what crosses it. No crossing arrows. The detail goes in a table under the diagram.
3. A color means one role, the same on every page: `client`, `server`, `worker`, `store`, `external`, `planned`. Nothing is told by color alone.
4. Movement shows the one path the diagram is about, plays a few seconds, and stops for a reader who asked for reduced motion.
5. A chart shows measured numbers only, with their source.
6. Every diagram carries a text alternative: `accTitle` and `accDescr`, or a `label`.

## 6. Templates

### Section added to a subsystem page

Add the section where the concept belongs (not at the end), then update the page's tables: the state table row of the part ("Not yet written" → "Available") and a "Where to intervene" row for the new place to change. Update the "What exists today" table and the "planned" steps of `overview.mdx` if the feature makes one exist.

### New subsystem page

Mirror `server.mdx`. The file name is the slug: `web.mdx` is served at `/area/web/`.

````markdown
---
title: Web client
description: What the web client does, how its parts fit together and where to find them in the code.
---

<One paragraph: what the subsystem is responsible for, what it knows nothing about, and a link to the [Overview](/area/overview/).>

This page tells you where to look when you need to change something. It describes what exists today and says plainly what does not exist yet.

| Part | State |
|---|---|
| <Part> | Available |
| <Part> | Not yet written |

## <Concept>

<The question the diagram answers, then the diagram, then its table.>

## Where to intervene

| You want to… | Look at |
|---|---|
| <Change something> | `src/<folder>/` |
````

### Decision record

`docs/adr/<number>-<slug>.md`, numbered after the last one, in the shape of `0001-file-de-jobs-bullmq-redis.md`: status and date, context (the requirements), the options with a comparison table and the measurements, the decision, its consequences. The subsystem page gets one paragraph and a link, and a `BarChart` when the decision rests on a measurement.

### README

Sections stay in their order. A command goes in its own `bash` block, followed by one sentence on what it produces and where.

## 7. Check before handing back

1. Every symbol, constant, value, file, folder, route and command the text names exists with that spelling and value: search for each one (`git grep -n`). A wrong name in the documentation is worse than none, because readers trust it.
2. Build the site and read the exit code without a pipe:

   ```bash
   bunx turbo run build --filter=@area/docs > /tmp/docs-build.log 2>&1; echo "exit: $?"
   ```

   The exit code must be 0 and the log must say "All internal links are valid".
3. Format and lint: `bunx biome ci .` from the repository root.
4. Look at every diagram you added or changed in the browser (`bunx turbo run dev --filter=@area/docs`, then `http://localhost:4321/area/`): in the light and the dark theme, at the width of the page and at the width of a phone, with the checks of `references/diagrams.md`. A diagram that was not looked at is not finished.
5. Reread the first paragraph of every section you touched as someone who has not read the code: it must say what the thing is and where it lives without the rest of the page.

## 8. Report

Tell the user, in a few lines:

- the pages touched, and the place in each;
- every sentence changed in text that already existed, before and after;
- the words searched for what the feature replaced, and the hits fixed;
- what was deliberately left undocumented, and why;
- the line for the pull request's `## Changes`, and that `Documentation` must be ticked in `## Type of Change`.

The documentation goes in the same pull request as the feature, so the site never describes code that is not on `main`. Commit it on its own (`docs(<scope>): document <the feature>`).
