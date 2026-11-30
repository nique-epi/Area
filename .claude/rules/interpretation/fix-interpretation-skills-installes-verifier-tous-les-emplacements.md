# RULE: "Skill installed" is checked in ALL locations, not just `.claude/skills/`

## Rule to apply

Before declaring a skill missing, check **all** the locations:
- `.claude/skills/` (local skills);
- `.claude/settings.json` → `extraKnownMarketplaces` **and** `enabledPlugins`;
- `~/.claude/plugins/marketplaces/`;
- `.agents/skills/` (cross-tool skills).

"Not in the session's invocable list" ≠ "not installed". State a skill's status only after this full check.

## Example

- ❌ **Before (incorrect)**: "the domain skills mandated by the CLAUDE.md are not installed."
- ✅ **After (correct)**: read `.claude/settings.json` → the skill is present in `enabledPlugins` → it is **enabled as a plugin**, even if it does not appear in the session's invocable list.
