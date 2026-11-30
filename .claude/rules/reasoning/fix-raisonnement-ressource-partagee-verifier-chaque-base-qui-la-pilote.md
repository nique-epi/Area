# RULE: A resource shared between environments is judged from ALL the databases that can mutate it — a measurement made in a single database closes no risk

## Context

Incident of 2026-09-04. The two videos of the demo seed had disappeared from the R2 bucket
`yuno-media-prod`, which dev/staging and prod share. Measured cause: the test account that had
uploaded them was deleted; the teardown deletes the account's `media_asset` rows (`sweepMedia`)
then calls `removePrefix('hls/<assetId>/')` on the bucket.

The seed was repointed to two re-uploaded videos. **On staging**, I measured that these new assets
belonged to `nolantest` — precisely the account used to test deletion. Then, after the prod seed, I
measured **on the prod database** that the same identifiers belonged to `yuno.demo`, and I wrote:

> "The fragility I had raised is therefore closed on this database: deleting `nolantest` will no
> longer take the demo videos with it."

That is false. Each database carries its own `media_asset` row for the same identifier, with its
own owner. Deleting `nolantest` **on staging** launches the purge **from staging**, on the shared
bucket: the objects disappear, and the prod rows — intact, still `ready` and `approved` — point to
bytes that no longer exist. Re-running the seed repairs nothing: `ensureSeedVideos` reuses a
servable row without querying the bucket.

The mistake was spotted eleven days later, while re-explaining the open PRs.

## Mistake made

Having declared a risk closed from a measurement made in ONE database, while the destructive effect
goes through a shared resource that several databases drive independently. The two facts needed
were already established in the conversation — a different owner on staging, a shared bucket
confirmed by the user — and I did not connect them.

## Root cause

I treated "the owner of this asset" as a single value, while there is one per database. The
question that closes the risk is not "who owns this asset here?", but "is there ONE database, among
all those that write to this bucket, where an ordinary action triggers the purge of this object?".
As long as a single one answers yes, the risk is open for all the others.

## Rule to apply

1. **Before declaring closed a risk that transits through an external resource** (bucket, cache,
   queue, search index), **list all the databases and all the environments that can mutate it.**
   E.g. every server deployment whose storage client targets the same bucket (in Yuno: each backend
   whose `StorageService` targeted `yuno-media-prod`).
2. **Measure the condition in each of them**, not only in the one whose `.env` is selected. A read
   on prod says nothing about what staging can destroy in the same bucket.
3. **A shared identifier does not imply a shared row.** The same UUID can exist in several
   databases with different owners, statuses and lifecycles. Any conclusion about "the asset" names
   the database it is talking about.
4. **Date and place a measurement that is reused later.** "On staging on 09/04, owner =
   `nolantest`" remains usable; "the owner is `yuno.demo`", with neither database nor date, will be
   read as universal.
5. **When a conclusion is corrected, say what it invalidates downstream**: here, deleting
   `nolantest` on staging becomes again an operation that breaks the demo in production.

## Example

- ❌ **Before (incorrect)**: read on prod → `owner = yuno.demo` → "deleting `nolantest` will no
  longer take the demo videos with it".
- ✅ **After (correct)**: "On prod, the two assets belong to `yuno.demo`. On staging, as of 09/04,
  they belonged to `nolantest`, and the bucket is shared: as long as that is true, deleting
  `nolantest` on staging erases the objects that prod serves. To close the risk, reassign the two
  staging rows — or measure that they no longer belong to it."
