# AREA — CLAUDE.md

Project context for Claude Code.

## The project

AREA (Epitech tek3) is an automation platform in the spirit of IFTTT / Zapier: a user connects
**services** (GitHub, Google, Discord…) and builds **AREAs**, each one linking an **Action** of a
service (the trigger) to a **REAction** of another service. The application server watches the
actions through **hooks** and runs the linked reactions.

Three parts, each one a deliverable:

| Part               | Role                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| Application server | Holds all the business logic, exposes a REST API, the only part that calls the services |
| Web client         | UI in a browser, talks to the server only through the REST API                          |
| Mobile client      | Android app, talks to the server only through the REST API                              |

Invariants from the subject:

- **The clients hold no business logic.** They display and forward; every rule lives in the server.
- **`docker-compose.yml` at the root** builds and runs the three parts: the server on port `8080`,
  the web client on port `8081`, the mobile client builds the APK into a volume shared with the web
  client, which serves it at `/client.apk`.
- **`GET /about.json`** on the server describes the client host, the current time and every service
  with its actions and reactions. It is the contract of what the platform offers.

The tech stack and the repo layout are **not chosen yet**. Once they are, fill in the sections
below (layout, commands), the `<src>` placeholder of the mobile feature-first rule, and update the `paths:` globs of the domain rules, which assume
`server/`, `web/` and `mobile/` at the root.

## Repo layout

To be written once the layout is set.

## Commands

To be written once the stack is set (dev, build, lint, test, format for each part, plus
`docker compose up --build`).

Never report a gate as green without having read its real output.

## Conventions and git workflow

- `.claude/rules/` is organized in subfolders by domain (`api/`, `mobile/`, `ui/`, `ci/`, `code-style/`,
  `testing/`, `files/`) plus four cross-cutting ones (`process/`, `reasoning/`, `interpretation/`, `shell/`).
  Each file is an isolated rule born from a real mistake, written in English. A violated rule is a
  defect, not a preference.
- Rules in `process/`, `reasoning/`, `interpretation/` and `shell/` have no `paths` frontmatter and load in **every**
  session. Rules in the domain subfolders carry a `paths:` frontmatter field and load only when
  Claude reads a matching file (see Claude Code's [memory docs](https://code.claude.com/docs/en/memory),
  "Path-specific rules"). Situational rules live in skills under `.claude/skills/`
  (`code-review`, `git-safety`, `commit-and-pr`) and load when their description matches the task.

| Situation               | Rule to apply                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Write a plan            | `.claude/rules/process/fix-format-plan-shows-all-code-and-explains-it.md` (industry approaches first, all the code, a usage example) |
| Write code              | `.claude/rules/process/official-docs-first.md` (read the official docs of the framework or service before touching code) |
| Commit                  | skill `commit-and-pr`, `.claude/rules/process/fix-process-pas-de-co-author-commit.md` (never a `Co-Authored-By` trailer) |
| Name a branch           | `.claude/rules/process/fix-process-nom-de-branche-type-slash-description.md` (`<type>/<description>`)                    |
| Open a PR               | skill `commit-and-pr` (PR in English, draft until validated)                                                             |
| Review code             | skill `code-review`                                                                                                      |
| Add/change an API route | `.claude/rules/api/fix-architecture-routes-rest-conventions.md`, `.claude/rules/api/bruno-api-tests.md` (one `.bru` per route) |
| Add mobile code         | `.claude/rules/mobile/fix-architecture-mobile-feature-first.md` (feature-first layout)                                   |
| Make a mistake          | `.claude/rules/process/errors-learning.md` (the mistake produces a new rule, filed under the matching subfolder)         |

- Commits follow Conventional Commits with a precise scope (`server`, `web`, `mobile`, `ci`,
  `docker`, `docs`, `tooling`…, see the `commit-and-pr` skill). No `Co-Authored-By` trailer and no
  mention of an AI tool in commits or pull requests.
- Code comments in English, minimal, no ticket references.
- Conversation in French; code, commits and pull requests in English.
