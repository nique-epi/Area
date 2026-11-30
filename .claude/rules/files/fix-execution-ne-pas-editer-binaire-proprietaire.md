---
paths:
  - '**/*.numbers'
  - '**/*.key'
  - '**/*.pages'
---

# RULE: Never edit a proprietary binary (.numbers/.key/.pages) in place — go through a text export (CSV/XLSX)

## Context

I was asked to revise a `.numbers` file (Apple Numbers, IWA format =
protobuf + Snappy, zipped). The `numbers-parser` lib **reads** the file fine, but
**crashes on save** (`stroke_sidecar` bug on Numbers 14.5). I worked around it
with a monkeypatch neutralizing the borders, wrote to the file, and announced
"verified" — when my only check was that the **same lib** reopened the file.
Numbers.app itself rejected the result (corrupted). On top of that, my process overwrote/
corrupted the backup I had created (318593 → 318544 bytes), removing the safety net.

## Mistake made

- **In-place** editing of a proprietary binary via a hack (monkeypatch) producing
  a file non-compliant with the native software.
- **False verification**: "the file reopens" tested with the tool that wrote it,
  not with the target software → an erroneous "OK" conclusion communicated as certain.
- **Unreliable backup**: corrupted by the process, so no real rollback was possible.

## Root cause

Assuming that a read/write round-trip by a third-party lib equals compatibility with the
proprietary software. IWA formats (Numbers / Keynote / Pages) are **not publicly
specified**; any write by a third-party lib is best-effort at best (loss of
formatting/data), corrupting at worst.

## Rule to apply

1. **Never write/edit a `.numbers`, `.key`, `.pages` in place** (nor any other unspecified
   proprietary binary) with a third-party lib. **Reading** is OK; **writing** is NOT.
2. To modify content: work on a **text export** — **CSV** (or **XLSX** if
   formulas/styles are needed) — produce the deliverable in that format, and let
   the user reimport into the binary if they wish.
3. **Never conclude "verified" on a binary** based on the lib that wrote it.
   A valid check = opening with the **target software** (which I cannot do) →
   so by default, treat any proprietary binary write as **NOT safe**.
4. Before any risky operation: **immutable backup** (timestamped copy), and **verify the
   backup** (size + hash) **before AND after** the operation, never leaving it in the
   process's write path.

## Example

- ❌ **Before (incorrect)**: `numbers-parser` + monkeypatch → `doc.save('spec.numbers')`
  → "zip OK, reopens → verified" (false: Numbers rejects the file).
- ✅ **After (correct)**: read the table via `numbers-parser`, apply the revisions in
  memory, write **`spec.csv`** (text, checked byte by byte), deliver the CSV; **do not
  touch** the `.numbers` file.
