# RULE: Before analyzing, indexing or reporting on the repo, check the checkout against `origin` — a stale tree produces confident, wrong findings

## Context

The user ran `/graphify .` from the main tree to build a knowledge graph of the repo. I built it
(AST over the code, agents over the docs, about 500k tokens) and reported findings, including a
"broken citation": the branch naming rule cites `fix-process-worktrees-inside-the-repo.md`, which
did not exist on disk.

Only when asked to commit the graph did I run `git rev-list --left-right --count origin/main...main`:
local `main` was **22 commits behind** `origin/main`. Upstream had split `.claude/rules/` into
domain subfolders, translated them to English, and added the very rule I had reported as missing.
The whole graph described an outdated repo, and the finding was false.

## Mistake made

1. Treated the working tree as the current state of the project without checking it against `origin`.
2. Reported a repo-level finding ("this file does not exist") from that tree, worded as a fact
   about the project.

## Root cause

A checkout is a snapshot, not the project. The main tree in this repo is rarely updated: work
happens in worktrees branched from `origin/main`, and PRs are merged on GitHub, so local `main`
drifts silently. Nothing in a file read or a `ls` says the tree is behind; only a comparison with
`origin` does.

## Rule to apply

1. **Before any repo-wide analysis, index, graph, audit or review of "the current state", run**
   `git fetch -q origin && git rev-list --left-right --count origin/main...HEAD` **and read it.**
   A non-zero left count means the tree is behind: stop, say so, and work from an up-to-date
   tree (a worktree on `origin/main`, or a fast-forward the user agrees to) before spending effort.
2. **A finding about what exists or is missing in the repo** ("file X does not exist", "nothing
   calls Y") is checked against `origin/main` (`git cat-file -e origin/main:<path>`) before it is
   reported, not only against the disk.
3. **When a finding turns out to come from a stale tree, retract it explicitly** in the next
   message, with the evidence (the commit count and the upstream path).
4. Complements `fix-raisonnement-ne-pas-halluciner-contenu-fichier.md`: that rule covers "I did not
   read the file"; this one covers "I read the file, but from a tree that is not the project".

## Example

- ❌ **Before (incorrect)**: `/graphify .` on a main tree 22 commits behind → report "the branch
  naming rule cites a file that does not exist".
- ✅ **After (correct)**: `git rev-list --left-right --count origin/main...HEAD` → `22 0` → "your
  `main` is 22 commits behind; I will build the graph from `origin/main`" → the cited rule is found
  in `.claude/rules/process/`.
