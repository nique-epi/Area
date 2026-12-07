# AGENTS.md

This app's versions of Astro and Starlight are likely newer than what you know. Read <https://docs.astro.build/en/getting-started/> and <https://starlight.astro.build/getting-started/> for the versions pinned in `package.json` before changing the config or a component.

The site is served under the base `/Area` (`astro.config.mjs`). Starlight does not add it to a link written in a page: an internal link is written `/Area/<page>/`, and the build fails on one that leads nowhere (`starlight-links-validator`).

Mermaid diagrams are drawn in the browser by `astro-mermaid`, so `bun run build` passes on a diagram that does not parse. Open the page in `bun run dev` after changing a diagram.

A page is written with the skill `document-feature` (`.claude/skills/document-feature/`): the house style, the six color roles and the components `Pipeline` and `BarChart` are described there and on the page `writing-documentation.mdx`.

`bun run lint` is Biome; `bun run typecheck` is `astro check`, which checks the props given to the components in the `.mdx` pages.
