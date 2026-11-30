# RULE: Never leave a tool-call artifact in the CONTENT written by Write

## Context

While writing a long PLAN.md file with the `Write` tool, the `content` was truncated
right in the middle of a verification block, and a fragment of the tool-call
SYNTAX (invocation closing tag, parameter tag) got pasted INTO the text of the
file. The written file was therefore malformed (unclosed XML tag + stray artifact).
The error happened again while writing the corrective rule itself.

## Mistake made

- Having produced a truncated / interrupted Write `content`, leaving an open tag
  (`<automated>` without a closing tag) and a fragment of the tool-call
  mechanics (`</invoke>`, `<parameter ...>`) inside the delivered file's content itself.
- Not having re-read the final render of the large content block before moving on.

## Root cause

With a very long `content` that itself contains a lot of XML-like tags
(`<task>`, `<verify>`, `<automated>`, `<action>`), the boundary between the CONTENT of the
file and the tool-invocation SYNTAX gets blurred: an internal XML block improperly
closed or a truncation derails the generation and a piece of the call syntax
ends up in the payload. This is a heightened risk on GSD files (PLAN.md, etc.) which
are themselves full of pseudo-XML.

## Rule to apply

1. **The `content` passed to `Write` must NEVER contain a fragment of the tool-call
   syntax** (no invocation closing tag, no
   `<parameter ...>` tag, no truncated call JSON). These are artifacts of the tool
   mechanics, never file content.
2. **Every tag opened in the content must be closed**: every `<verify>` has its
   `</verify>`, every `<automated>` has its `</automated>`, every `<task ...>` has its `</task>`.
   The content must be complete and self-consistent from the first to the last character.
3. **For a long file dense with tags** (PLAN.md GSD and similar): prefer
   building the content in a single complete, continuous pass; never "cut"
   in the middle of a block. If the content is too large for one reliable generation,
   write a complete and valid base first, then extend it with targeted `Edit`s
   (never with a partial `Write` that leaves tags open).
4. **After a Write of large content, check the end of the file**: verify that the
   last block is properly closed and that no call artifact is there (a `grep`
   for the invocation tag name or a glance at the last lines is enough), BEFORE
   moving to the next step.

## Example

- ❌ **Before (incorrect)**: `Write content="... <verify><automated>cmd ...` (the content
  stops abruptly, `<automated>` never closed, and a fragment of tool-invocation
  syntax appears in the file's text).
- ✅ **After (correct)**: `Write content="... <verify><automated>cmd</automated></verify>
</task></tasks> ... <output>...</output>"` (all tags closed, zero call
  artifact, complete content from end to end); then a quick check of the end of the file.
