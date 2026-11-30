# RULE: Check the client/backend split of a processing step before deciding

## Rule to apply

Before settling an architecture for a pipeline (media, data, notifications, OAuth tokens, action polling…), **check in the reference — the AREA subject, and the existing code of both the server and the clients — the exact split of client/backend responsibilities**: who encodes, who transcodes, who stores, who calls the third-party service, who notifies. Never transpose a generic best practice ("compress before uploading") if the reference does otherwise. When ambiguous, read the code on both sides (client repository/API layer + server endpoints) before announcing a choice.

## Example

- ❌ **Before (incorrect)**: announcing "local transcode with `AVAssetExportSession` + background upload" because it is the generic iOS best practice.
- ✅ **After (correct)**: read the Flutter upload repository and the backend endpoints → notice that the client uploads the raw file and that the backend transcodes asynchronously → replicate that contract, and keep on the iOS side only what the client really does.
