# RULE: Git worktrees live inside the repo, in `.claude/worktrees/` — never as sibling folders in `~/Code`

## Context

Over a few weeks of parallel work, `~/Code` ended up with five Novra folders:
`Novra`, `Novra-ci`, `Novra-gitleaks`, `Novra-rule`, `Novra-rules-reorg`. Four of them
were `git worktree` checkouts created next to the main tree, one per branch, and left
behind after their PRs were merged. The user asked why there were several Novra
folders and said it was turning into a mess.

## Mistake made

Created worktrees as siblings of the repo (`../Novra-<topic>`) and never removed them.
Nothing in the folder name or location said they were worktrees of the same repo, so
they looked like duplicate clones.

## Root cause

`git worktree add ../<name>` is the form shown in most examples, so the sibling
location became the default. `.claude/worktrees` was already in `.gitignore`, but no
rule pointed to it. No step of the workflow said to remove a worktree once its PR was merged.

## Rule to apply

1. **Create every worktree under `.claude/worktrees/<name>`** of the main tree, never
   as a sibling in `~/Code`:
   `git -C <main tree> worktree add .claude/worktrees/<name> -b <branch> origin/main`
2. **`<name>` is the topic of the branch**, without the repository name as prefix (the parent
   folder already says it).
3. **Remove the worktree as soon as its PR is merged or abandoned — it is the last step
   of the merge, not a later chore.** Right after a PR is merged, confirm it on GitHub
   (point 4), then run `git worktree remove .claude/worktrees/<name>` and
   `git branch -D <branch>`. A merged PR whose worktree still exists is an unfinished task.
   `git worktree remove` refuses a dirty tree: read its output, never force it.
4. **Judge "merged" from GitHub, not from git.** PRs are squash-merged, so
   `git branch --merged` and `git rev-list origin/main..<branch>` still report the
   branch as unmerged. Use `gh pr list --head <branch> --state all` and read the state.
5. **Before adding a worktree, run `git worktree list`** and clean up the ones whose
   PR is already merged.
6. In a worktree, target it with `git -C <worktree>` rather than `cd`
   (cf. the `git-safety` skill).

### From a session that runs in a worktree, `-C <main tree>` is never dropped

1. **A relative `.claude/worktrees/<name>` is resolved from the current folder**: typed from a session that itself runs in a worktree, it creates the new worktree inside that one (`.claude/worktrees/<session>/.claude/worktrees/<name>`). The `-C <main tree>` of point 1 is what makes the relative path start from the main tree: keep it, the main tree being the first line of `git worktree list`.
2. **Read `git worktree list` right after the command**: the new line sits next to the others, never under one of them. A nested one is moved with `git worktree move <nested path> <main tree>/.claude/worktrees/<name>`.

## Example

- ❌ **Before (incorrect)**: `git worktree add ../Novra-ci ci/github-workflow` → a fifth
  `Novra*` folder in `~/Code`, still there weeks after PR 6 was merged.
- ✅ **After (correct)**: `git worktree add .claude/worktrees/ci -b ci/github-workflow origin/main`
  → invisible from `~/Code`, gitignored, and removed with `git worktree remove` once
  `gh pr list --head ci/github-workflow --state all` shows `MERGED`.
- ❌ **Before (incorrect)**: from the session's worktree, `git worktree add -q .claude/worktrees/rule-cited-model-compared -b … origin/main`, without `-C <main tree>` → the worktree landed under the session's own folder.
- ✅ **After (correct)**: `git worktree list` read → `git worktree move` to the main tree's `.claude/worktrees/`, and `git -C <main tree> worktree add …` typed the next time.
