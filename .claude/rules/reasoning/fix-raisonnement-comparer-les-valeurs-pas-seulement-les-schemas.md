# RULE: Compare the VALUES exchanged, not only the schemas — parity of paths/fields does not prove parity of behavior

## Rule to apply

Facing a behavior divergence between two clients of the same backend, never conclude "nothing to fix" from a schema comparison. **Compare the concrete values** exchanged, especially the **identifiers**: case, normalization, id space (auth UID vs business id), encoding. Check how the backend compares these ids (case-sensitive string equality? type cast?). Reproduce the hypothesis empirically (an isolated test) **before** presenting it as the cause — as for the false lead on dates here.

### The claim about `.iso8601` only holds from iOS 26

The sentence "`JSONDecoder.dateDecodingStrategy = .iso8601` decodes fractional seconds just fine"
was measured on iOS 26. **On iOS 18 it is false**: the strategy there rejects a date with
milliseconds ("Expected date string to be ISO8601-formatted"), which emptied the feed and the inbox
from the first real session on 18.6 after the deployment target was lowered. The app's decoder now
reads both forms (`.serverInstant`, `Core/Network/Endpoint.swift`). General lesson: a claim about
an API's behavior written in a rule carries the platform/runtime version on which it was measured,
and is re-checked on the oldest supported runtime with a real payload.

## Example

- ❌ **Before (incorrect)**: "The profile endpoints and DTOs are an exact match of the Flutter app, nothing to align."
- ✅ **After (correct)**: notice that `user.id.uuidString` is UPPERCASE while the backend expects/compares the lowercase JWT `sub`; normalize at the source (`id: user.id.uuidString.lowercased()`) so that `isOwner`, `isOrganized(by:)` and the follow match.
