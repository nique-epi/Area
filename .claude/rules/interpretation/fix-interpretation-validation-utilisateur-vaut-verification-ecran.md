# RULE: A "that's perfect" from the user IS the on-screen check — never record that it did not happen

## Rule to apply

1. **When I have delivered a test procedure and the user answers with a validation**
   ("that's perfect", "spot on", "ok merge", "all good"), **the definition-of-done box "run and
   checked on screen" (emulator, device or browser) is satisfied**, in the same way as my own
   on-screen check: their verdict is authoritative.
2. **Never write — in a state/progress file, a commit, a PR or an answer — that a check "did not
   happen" unless the user said so.** Write what is known: "validated by the user on \<date\>",
   never what is assumed from their silence.
3. **If the doubt is real and what follows depends on it, ask the question before recording** —
   one line. Recording an assumption costs more than a round trip: it becomes a fact for every
   following session, and it is the user who has to refute it.

## Example

- ❌ **Before (incorrect)**: "Merged **before** on-screen check" in `STATE.md`, and "the on-screen check did not happen before the merge" in the answer — while they had run the protocol.
- ✅ **After (correct)**: "Checked on screen by the user (FR/EN), then squash-merged on 2026-08-15" — their "that's perfect" **is** the test verdict.
