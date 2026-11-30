# RULE: A memory-loading filter is checked with `/context` from the main checkout AND from a worktree

## Rule to apply

1. **`claudeMdExcludes` compares absolute paths.** A pattern targeting the worktrees (`**/.claude/worktrees/**`) also excludes the `CLAUDE.md` and the rules of a session **launched in** a worktree, since its own path contains that segment.
2. **The filter for worktree copies lives in the main checkout's `.claude/settings.local.json`**, as an absolute path to `<checkout>/.claude/worktrees/**`. That file is ignored by git: it does not exist in the worktrees, so a worktree session loads its own rules. Never in `~/.claude/settings.json`, which applies to every session.
3. **Every filter change is checked with `/context` in two fresh sessions**: one opened in the main checkout, one opened in a worktree. Each must list the project's `CLAUDE.md` and its rules, exactly once. A single checked session proves nothing for the other.
4. **If a session ran without the repo's rules**, tell the user and re-read its work against the rules before delivering it.

## Example

- ❌ **Before (incorrect)**: `"claudeMdExcludes": ["**/.claude/worktrees/**"]` in `~/.claude/settings.json` → the worktree session that wrote PR #216 only saw the global `CLAUDE.md` and `MEMORY.md`.
- ✅ **After (correct)**: the pattern as an absolute path in the main checkout's `.claude/settings.local.json`, then `/context` checked from the checkout (98 rules, once) and from a worktree.
