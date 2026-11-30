---
paths:
  - '.github/workflows/**/*.{yml,yaml}'
---

# RULE: The workflow of a tag `push` is read IN THE TAG'S TREE — a fix merged on `main` never repairs a tag already set

## Context

Release `v1.1.0`. `release.yml` still carried
`runs-on: ${{ vars.CI_RUNNER || 'self-hosted' }}` while `CI_RUNNER` was defined neither on the repo
nor on the org: the expression resolved to the empty string, the job fell back on `self-hosted`,
and that pool had been removed when the CI went back to hosted runners.

First symptom, already misleading: the run did not **fail**, it was **cancelled** — it stayed in
the queue until GitHub killed it, `cancelled` after 4 min 57, **zero steps executed**, nothing in
the log naming the cause. The only useful trace was `Requested labels: self-hosted`.

I opened the PR fixing `release.yml`, then I wrote to the user:

> After the merge, the tag will need to be pushed again to trigger the promotion:
> `git push origin :refs/tags/v1.1.0 && git push origin v1.1.0`

The user blocked: "are you sure that since the tag points to a commit that doesn't have the current
CI it works?", pasting the line that settles it —
`Job defined at: yuno-project/backend/.github/workflows/release.yml@refs/tags/v1.1.0`.

Meanwhile my instruction had been followed: the re-pushed tag produced a second run **cancelled
identically**. The fix lived on `main`; the tag still pointed to the commit before it.

## Mistake made

Having asserted that a workflow fix merged on `main` would repair a run triggered by a **tag** set
before. And having delivered, on that basis, a command the user ran — which replayed exactly the
same failure and consumed one more run.

## Root cause

Confusion between two things that both look like "the repo's config" and are not resolved in the
same place:

- **the YAML file** — read in the **tree of the pushed ref**. For a tag, that is the tree of the
  tagged commit, frozen. `main` has no influence on it.
- **the context values** (`vars.*`, `secrets.*`) — read at runtime in the repo's **settings**. A
  later change does affect them, including for an old tag.

`runs-on: ${{ vars.CI_RUNNER || 'self-hosted' }}` mixes both in a single line, which makes the
confusion easy: the left half comes from the settings, the structure comes from the tag.

## Rule to apply

1. **Before asserting that a workflow fix repairs a run, READ the file at the ref concerned**,
   never on `main`: `git show "<tag-or-branch>:.github/workflows/<file>.yml"`. It is a read, not a
   deduction (cf. `fix-raisonnement-ne-pas-halluciner-contenu-fichier.md`).
2. **A ref whose workflow is broken has only two ways out**, and both must be named to the user
   before they decide:
   - **move the ref** to a commit that carries the fix (`git tag -f` + force push);
   - **change a value resolved at runtime** (repo variable or secret), which takes back control
     over the old file without touching it.
3. **When moving a tag, check that the artifact the workflow CONSUMES exists for the new commit.**
   Here the promotion promotes `:<sha>`: moving the tag before the new commit's CI had published
   its manifest would only have changed the shape of the failure.
4. **`cancelled` is not `failure`.** A job requesting labels that no runner provides stays in the
   queue then is cancelled: no step, no message about the cause. Look for `Requested labels:` in
   the job log before concluding anything else.
5. **Never deliver a command that re-runs a pipeline without having checked that it changes an
   INPUT of the failure.** Re-pushing an identical tag on an identical commit replays an identical
   workflow: nothing has changed, and the run is billed.
6. Neighbor of `fix-execution-valider-contre-la-version-de-la-cible.md`: there the validator was not
   the target's; here the file read was not the one the target runs.

## Example

- ❌ **Before (incorrect)**: "The PR fixes `release.yml`. After the merge, push the tag again:
  `git push origin :refs/tags/v1.1.0 && git push origin v1.1.0`." → second run `cancelled`
  identically, the tag still reading the `self-hosted` of its own tree.
- ✅ **After (correct)**: `git show "v1.1.0:.github/workflows/release.yml" | grep runs-on` →
  `self-hosted` → the problem is the tag, not `main`. Wait for the fixed commit's CI to publish its
  manifest, then `git tag -f -a v1.1.0 <fixed-commit>` + force push →
  `git show "v1.1.0:…" | grep runs-on` → `ubuntu-latest` → promotion **success in 23 s**,
  `:1.1.0` `:1.1` `:1` written, `linux/amd64` and `linux/arm64` checked.
