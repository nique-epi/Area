# RULE: A sub-issue carries its own scope and acceptance criteria — "Sub-issue of T12." is not a task

## Rule

1. **Every sub-issue created in the tracker has three sections**: Périmètre (what it delivers and where), Critères d'acceptation (2 to 5, each checkable by a command, a screen, a test or a file), Notes (parent issue, "blocked by", context). No user story: that stays on the parent.
2. **Every acceptance criterion of the parent is carried by at least one of its sub-issues.** Splitting a parent means splitting its criteria, not only its title.
3. **Before creating sub-issues in bulk, write one in full and show it**; the batch follows that example.
4. **A criterion only names a technology, route, table or file that a source states** (the parent, the plan, the subject, the code). Otherwise it describes the expected result.

## Example

- ❌ **Before (wrong)**: 106 sub-issues created with the description "Sous-issue de T12." or "Sous-issue de T05. Bloquée par T05.1." → Lukas starts T12.2 (FR/EN with next-intl) with no way to know when it is done.
- ✅ **After (right)**: T12.2 states its scope (the whole main flow in French and English), five checkable criteria (messages files, language switch kept on reload, `lang` attribute, a test for missing keys…) and its parent in Notes.
