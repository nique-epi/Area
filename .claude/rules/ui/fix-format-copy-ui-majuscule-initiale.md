---
paths:
  - 'apps/web/**'
  - 'apps/mobile/**'
---

# RULE: All UI copy starts with a capital letter

## Rule to apply

**Every UI string written in the code — label, caption, subtitle, placeholder, badge, CTA, meta line — starts with a capital letter**, even if the mockup or the reference app writes it in lowercase. This holds for the source-language string **and** each of its translations in the localization resources (on Android, the `strings.xml` files). The only exceptions: **content** (a username, the name a user gave to an AREA — rendered verbatim), a literal starting with a symbol/emoji or an interpolated value ("%d friends are going"), and technical conventions ("@username" where the @ comes first).

When re-reading a screen, a string with a lowercase initial is fixed like a bug: fix the resource (code + localization resources, translations included) right away.

## Example

- ❌ **Before (incorrect)**: `Text("exact address at reveal")`, `Text("including $n mates")`, `Text("by @$user")`.
- ✅ **After (correct)**: `Text("Exact address at reveal")`, `Text("Including $n mates")`, `Text("By @$user")`.
