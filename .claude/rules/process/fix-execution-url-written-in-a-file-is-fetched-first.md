# RULE: A URL written into a file of the repository was fetched in the turn that writes it — never typed from the shape other sites use

## Context

Writing `apps/docs/AGENTS.md`, I told the next agent to read `https://docs.astro.build/llms.txt`
and `https://starlight.astro.build/llms.txt`. The two other apps point to such an index
(`docs.nestjs.com/llms.txt`, `docs.expo.dev/llms.txt`), so I wrote the same path for Astro and
Starlight without opening it. Both addresses answer 404. The reviewer found it with `curl`.

## Mistake made

Wrote two addresses into a file that tells agents where the documentation is, without fetching
them. The file was meant to prevent work from memory, and it was itself written from memory.

## Root cause

Analogy taken for a fact: two sites publish an index at that path, so the third was assumed to.
Nothing fails when a Markdown file holds a dead external link: Biome, the build and the internal
link checker all stay green.

## Rule to apply

1. **Every external URL added to a file of the repository** (an `AGENTS.md`, a rule, a skill, a
   page, a README, a workflow comment) **is fetched in the turn that writes it**, and its status read:
   `curl -s -o /dev/null -L -w '%{http_code} %{url_effective}\n' '<url>'`. The command follows
   redirects: the status is the one of the last address, printed next to it. Only an address
   that answers 200 goes in, and one that redirects is written as the address it lands on.
2. **A URL that carries a version or a path built by analogy** (`/llms.txt`, `/v<major>/`,
   `/en/latest/`) is the first suspect: fetch it even when the same path exists on a sibling site.
3. **When the address does not answer**, look for the page that does and write that one, or name
   the installed documentation in `node_modules`. Never keep the guessed address "as a pointer".
4. **In the report, say which addresses were fetched** and what they answered.

## Example

- ❌ **Before (incorrect)**: `Read <https://docs.astro.build/llms.txt>` written in `AGENTS.md`
  because NestJS and Expo have one → 404.
- ✅ **After (correct)**: `curl` on the address → 404 → `curl` on
  `https://docs.astro.build/en/getting-started/` → 200 → that address is written.
