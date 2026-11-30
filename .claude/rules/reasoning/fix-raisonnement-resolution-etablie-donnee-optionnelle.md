# RULE: Resolve an optional piece of data the way the existing surfaces resolve it — look for the established fallback before writing a new check

## Rule to apply

Before writing a check on an optional field of an entity, **look for how the existing surfaces resolve that field** (grep the field name): if a fallback is already established (`party.organizer ?? owner`), reuse it — ideally through the same helper — rather than writing a direct test of the field. An optional field that is nil in the real payload makes a direct check silently always-false.

## Example

- ❌ **Before (incorrect)**: `party.isOrganized(by: currentUserID)` alone → `organizer` omitted on the profile grids → never true.
- ✅ **After (correct)**: `(party.organizer?.id ?? owner?.id) == currentUserID || party.isOrganized(by: currentUserID)` — the resolution that `feedItem(from:owner:)` already applies.
