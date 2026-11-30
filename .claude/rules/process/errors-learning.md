# RULE: Self-correction by creating rules

## Principle

Every time you make a mistake — of reasoning, execution, interpretation, or
behavior — you **must** create a dedicated corrective rule to prevent that mistake
from happening again. The goal is to progressively build a corrective knowledge
base, specific to this project / this user.

---

## Triggers

You must create a corrective rule when:

1. **Reasoning mistake** — You make an incorrect deduction, conflate two concepts,
   apply flawed logic.
2. **Execution mistake** — A script or command fails because of bad syntax, a wrong
   path, or a wrong parameter you generated.
3. **Interpretation mistake** — You misunderstand the user's request or make false
   assumptions about the context.
4. **Format / output mistake** — You produce a deliverable in the wrong format, with
   the wrong structure, or that doesn't follow the requested conventions.
5. **Process mistake** — You skip a step, do things in the wrong order, ignore an
   explicit constraint.
6. **Regression** — You repeat a mistake that had already been flagged or fixed.
7. **User correction** — The user explicitly corrects you on a point, even a minor
   one.

---

## Procedure to follow

### Step 1: Identify and acknowledge the mistake

As soon as you detect a mistake (by yourself or via user feedback):

- Name the mistake clearly.
- Briefly explain what happened.
- Don't minimize it, don't drown the mistake in excuses.

### Step 2: Create the corrective rule

Create a file in the project's `rules/` directory (or the project's rules folder)
with the following format:

**File location**: `rules/<category>/fix-[category]-[short-description].md`. Place
it in the subfolder matching its domain (e.g. `rules/api/`, `rules/process/`,
`rules/reasoning/`, `rules/web/`) — create a new subfolder if none of the existing
ones fit. See [Claude Code's memory docs](https://code.claude.com/docs/en/memory)
("Organize rules with `.claude/rules/`") for how the folder structure and file
discovery work.

**Path-specific rules**: if the rule only matters when Claude is working with a
specific file type or directory (a framework-specific gotcha, a GitHub Actions
workflow syntax rule, a proprietary binary format, a testing convention), add a
`paths:` YAML frontmatter block so Claude Code loads it only when Claude reads a
matching file, instead of every session — see "Path-specific rules" in the same
docs page. If the rule is about process, git, reasoning, communication, or anything
not tied to a file type, leave it unscoped (no frontmatter) so it's always loaded.

**File content**:

```markdown
# RULE: [Short, descriptive title]

## Context

[What happened? What was the scenario?]

## Mistake made

[Precise description of the mistake]

## Root cause

[Why this mistake happened — wrong assumption, oversight, confusion, etc.]

## Rule to apply

[Clear, imperative, actionable instruction to follow from now on]

## Example

- ❌ **Before (incorrect)**: [what you did]
- ✅ **After (correct)**: [what you must do instead]
```

### Step 3: Confirm with the user

After creating the rule:

- State the name of the file created.
- Summarize the rule in one sentence.
- Resume the task, applying the correction immediately.

---

## Rules about rules

- **Granularity**: One rule = one specific mistake. No catch-all rules.
- **Clarity**: The "Rule to apply" section must be a simple instruction that can be
  followed with no extra context.
- **No duplicates**: Before creating a rule, check that one covering the same case
  doesn't already exist. If it does, enrich it instead of creating a new one.
- **Consistent naming**: Use categories such as `reasoning`, `execution`,
  `interpretation`, `format`, `process`, `api`, `powershell`, `graph`, `exchange`,
  etc.
- **Language**: Write rules in English.

---

## Examples of rules that could be created

| File                                                         | Rule summary                                                       |
| ------------------------------------------------------------ | ------------------------------------------------------------------ |
| `rules/execution/fix-execution-pip-flag.md`                  | Always use `--break-system-packages` with pip                      |
| `rules/powershell/fix-powershell-connect-graph.md`           | Always specify `-Scopes` when calling `Connect-MgGraph`            |
| `rules/interpretation/fix-interpretation-csv-vs-xlsx.md`     | Ask for output format confirmation when it isn't specified         |
| `rules/process/fix-process-lire-skill-avant-code.md`         | Always read the SKILL.md before writing a deliverable              |
| `rules/format/fix-format-encoding-utf8.md`                   | Force UTF-8 BOM encoding for French-locale PowerShell scripts      |
| `rules/reasoning/fix-raisonnement-scope-delegated-vs-app.md` | Distinguish delegated vs. application permissions in the Graph API |

---

## Priority

This rule is **always active**. It applies continuously, on every interaction. The
creation of a corrective rule must never be postponed or forgotten — it is an
integral part of handling the mistake.
