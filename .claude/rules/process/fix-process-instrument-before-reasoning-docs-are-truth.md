# RULE: Instrument BOTH ends of a channel before reasoning, and conclude only from the docs — never from an API hunch

## Rule

### 1. Instrument both ends of a channel, before the first line of fix

As soon as a value crosses a boundary — client → network → server, server → snapshot → client, key press → component → system — and the observed behavior does not match, **put a log where it is emitted and a log where it is received**, with the identity of the sender and the receiver (client id, sequence number, entity id, tick). A send without a matching receive *is* the answer.

### 2. Two round trips without evidence = stop coding

At the **2nd** user feedback on the same symptom, no further fix goes out until a measurement has been produced: instrument, have it run, read. This is the "what to do instead" of `fix-process-do-not-over-engineer-step-back.md`.

### 3. The source of truth is the documentation, not intuition

No API behavior is asserted, coded, or written in a doc comment without having been **read**, in this order:

1. the **sources or type definitions of the installed version** (the dependency folder of the project) — they describe the version actually used, which can differ a lot from the one the model remembers;
2. the **official documentation** of that version;
3. a **web search**, as soon as the topic is a subtle behavior (when a webhook is delivered, how an OAuth token is refreshed, which thread or event loop runs a handler).

Cite the source in the answer. A claim without a source is a hypothesis and is stated as such.

### 4. A doc comment only contains verified facts

An assumption written in a comment becomes a fact for every following session.

### 5. Prefer the API that makes the bug impossible

When two primitives exist, choose the one whose **shape** rules out the class of bug. A failed lookup returns an empty `std::optional` or an `end()` iterator, never a plausible neighbor (index 0, default entity).

### 6. A guarantee taken from a source keeps the source's scope

1. **Copy the qualifiers with the claim**: "expected", "on modern IPv4 paths", "for compliant implementations", "by default". A source that says "should" or "is expected to" never becomes "always" or "never" in my text.
2. **Before writing "never", "always", "on any path", "in every case"**, find the sentence of the source that says it. If none does, the word goes, and the case the source leaves open is written down ("a path with a smaller MTU may still fragment it").
3. **Reread the cited section for its limits**, not only for the figure I came for: the exceptions are usually in the next paragraph.

### 7. A template constructor is read with its definition

1. **Before calling a constructor or a function template of a library with a type of my choice**, read its definition too (the `.inl` or the body in the header), not only its declaration: the declaration says what it takes, the definition says which conversions it does, and an implicit conversion inside it refuses the types that would lose precision.
2. **When a duration, a number or a string goes through such a conversion, pass the type the definition stores**: `sf::Time(std::chrono::duration_cast<std::chrono::microseconds>(duration))`, since `sf::Time` keeps microseconds.

### 8. A delay written next to an effect is the one the code compares where the effect happens

1. **Before writing "X happens after <a delay>"** in a doc comment, a page or a reply (a seat freed, a session closed, a retry given up), find the line of code that does X and copy the constant it compares there: `git grep -n '<the call that does X>'`, then read the condition above it.
2. **A constant named after a timeout may only start a stage that a second delay ends.** Read the doc comment of every constant the condition names, and of the constants next to it in the same header: `RECONNECTION_GRACE` says it is "counted from SESSION_TIMEOUT".

### 9. A source cited as the model of a design is compared with the design, case by case

1. **Before writing "this is the model of X" or "X does the same"** in a plan, a decision record or a reply, read the whole page cited, not the paragraph that holds the mechanism I came for.
2. **List every case the page describes** (the first run, turning the thing on, turning it off, an item that changes, a limit) **and write next to each what my design does.** A case the page handles and my design does not is a gap to close, or a difference to state with its reason, before the design is shown.
3. **The cases about the start and the stop are read first**: a mechanism copied without its first run fires for everything that already exists.

## Example

- ❌ **Before (wrong)**: "the client doesn't see the other players, it must be the interpolation" → three fixes to the interpolation.
- ✅ **After (right)**: a log when the snapshot is sent (tick, entity count) and one when it is received (tick, entity count) → the client receives 0 entities → the server serializes before adding the players → targeted fix.
- ❌ **Before (wrong)**: RFC 9000 says 1200-byte datagrams are "expected" to pass on "modern IPv4 and all IPv6" paths → the page says "IP never fragments a datagram of this protocol, on any path".
- ✅ **After (right)**: "QUIC relies on the same figure and expects it to pass on all IPv6 paths and on modern IPv4 paths; a path with a smaller MTU may still fragment or drop one of this protocol's datagrams." (RFC 9000's ban on IP fragmentation binds QUIC senders, not this protocol.)
- ❌ **Before (wrong)**: the decision record on event deduplication cited Zapier's deduplication page for "one id per item, compared with the ids already seen", and the polling job queued one run per item at its first poll; the same page says a Zap that is turned on stores the existing items without triggering. A reviewer found it.
- ✅ **After (right)**: the page read whole, its cases listed (first turn-on, turn-off, an item seen again) with what the job does for each → the first poll records the existing events and starts no run, before the plan is shown.
- ❌ **Before (wrong)**: `sf::Time(THEME_FIRST_BEAT)` with a duration in nanoseconds, after reading only `Time(const std::chrono::duration<Rep, Period>&)` in `Time.hpp:57` → `no matching constructor for initialization of 'std::chrono::microseconds'` from `Time.inl:39`.
- ✅ **After (right)**: `Time.inl:39` read: it initializes `std::chrono::microseconds` from the duration, so the call casts first, `duration_cast<std::chrono::microseconds>(THEME_FIRST_BEAT)`.
- ❌ **Before (wrong)**: the doc comment of `PlayerConnection::leave()` said that when no copy of the `Disconnection` arrives, the server "frees the place once the player was silent for SESSION_TIMEOUT", taken from the first timeout found; at 5 s the server only marks the player away and keeps its seat.
- ✅ **After (right)**: `Departures.cpp:50` read: the session closes at `SESSION_CLOSING_TICKS`, the ticks of `SESSION_SILENCE_LIMIT` (`SESSION_TIMEOUT` plus `RECONNECTION_GRACE`, 20 s while the server keeps its pace, since it counts the ticks it runs), so the comment names `SESSION_SILENCE_LIMIT` and that condition.
