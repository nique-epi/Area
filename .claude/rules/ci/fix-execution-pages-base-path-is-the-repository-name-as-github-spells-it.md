---
paths:
  - 'apps/docs/astro.config.mjs'
  - '.github/workflows/docs-ci.yml'
---

# RULE: The base path of a GitHub Pages site is the repository's name with its exact case — read it from the API, never from the remote URL

## Context

The documentation site was configured with `base: '/area'`, and every internal link and the
README pointed to `https://nique-epi.github.io/area/`. The git remote is written
`github.com:nique-epi/area.git`, and GitHub accepts either case there. The repository is named
`Area`: once Pages was enabled, its API gave `https://nique-epi.github.io/Area/`. A Pages path is
case-sensitive, so a site built for `/area` asks for its styles and scripts at an address that
does not exist.

The build, the internal link checker and the local preview were all green: they only compare the
site with its own `base`.

## Mistake made

Took the base path from the remote URL and the folder name, without reading the repository's
name on GitHub.

## Root cause

GitHub is case-insensitive on repository URLs and case-sensitive on Pages paths. No local gate
knows the address the site will be served at.

## Rule to apply

1. **Read the name before writing `base`**: `gh api repos/nique-epi/area --jq .name`. The base is
   `/<that name>`, character for character.
2. **Once Pages is enabled, read the address it gives**:
   `gh api repos/nique-epi/area/pages --jq .html_url`, and compare it with `site` + `base` of
   `astro.config.mjs` and with every address of the site written in the README, the skill and the
   pages.
3. **After the first deployment, fetch the home page, written with its trailing slash, and one
   asset it references**, with the command of
   `fix-execution-url-written-in-a-file-is-fetched-first.md`
   (`curl -s -o /dev/null -L -w '%{http_code} %{url_effective}\n' '<url>'`): both answer 200 at
   the address written. Without the slash the home page answers 301, which says nothing about
   the deployment. A green deploy job does not prove the pages find their files.

## Example

- ❌ **Before (incorrect)**: remote `nique-epi/area.git` → `base: '/area'` → the site is served
  under `/Area/` and its pages load no style.
- ✅ **After (correct)**: `gh api repos/nique-epi/area --jq .name` → `Area` → `base: '/Area'`,
  links written `/Area/<page>/`.
