# RULE: "Retried at next launch" is not a recovery — every failure path must have a trigger WITHIN the session

## Rule to apply

Facing any `catch` about to be left empty, any swallowed error (`try?`, an ignored promise
rejection) and any early `return` on a network call failure:

1. **Name the recovery trigger, and show it in the code.** "At next launch", "when the token
   rotates", "at the next navigation" only count if you can point to the line that will call the
   path again. Otherwise there is no recovery, there is an abandonment.
2. **A background activation state (token, registration, subscription) is kept in two parts**:
   what the server has **acknowledged** and what is still **owed** to it. Clearing the claim on
   failure (`claim = nil`) replays nothing — it only forgets there was something to do.
3. **Provide at least one in-session trigger.** Coming back to the foreground is the cheapest and
   most relevant (the network has often come back); add a bounded backoff on the call itself when
   the user can stay in the app for hours. On the server, the equivalent is a retry with bounded
   backoff or a job that is re-queued, never a log line and a drop.
4. **The doc comment only promises what the code does.** Writing "requested again at the next
   foreground" is only legitimate once the method that does it is written and called.

## Example

- ❌ **Before (incorrect)**: `guard let token = try? await Messaging.messaging().token() else { return }` + "the next launch asks again" → nothing asks again, the device stays unreachable for the whole session.
- ✅ **After (correct)**: the failure is logged, the owed registration is kept (`pendingRegistration`), the call retries with a bounded backoff, and `resumeRegistration()` — called on return to the foreground — resumes the chain at the link that stalled.
