# RULE: A technology the team chose is not a constraint of the subject — check the subject before calling anything "imposed"

## Context

While explaining how to make the technology choices defensible, I wrote that "Better Auth is
imposed, so the back-end must be in TypeScript", and proposed to treat it as an eliminatory
criterion that removes Spring Boot and Go before any scoring. The user corrected me: Better Auth is
not imposed, the team picked it because they know it. The subject only requires local
authentication with a username and password, and authentication through an external identity
provider using OpenID Connect.

## Mistake made

Presented a team decision as a requirement of the subject, without opening the subject. Built a
recommendation on it (an eliminatory criterion) that would have hidden a decision the team must
justify, behind a rule that does not exist.

## Root cause

Better Auth had been in the plan, the analyses and the issues for the whole session. Repetition
turned it into a given. Nothing marked which inputs come from the subject and which come from the
team.

## Rule to apply

1. **Before writing "imposed", "required" or "the subject demands"**, find the sentence of the
   subject that says it (`area-project.pdf`, the bootstrap, the additional features catalogue) and
   quote it. No sentence found = it is a team choice, and it is written as such.
2. **A team choice that other choices depend on needs its own justification.** When a criterion of
   a matrix is "integration with X" and X is a team choice, the matrix is circular until X itself
   has been compared with alternatives.
3. **An eliminatory criterion only comes from the subject** (or from a constraint the user states).
   A team preference is a weighted criterion, never a filter.

## Example

- ❌ **Before (incorrect)**: "Better Auth is imposed, so Spring Boot and Go are eliminated before scoring."
- ✅ **After (correct)**: "The subject requires local authentication and OIDC (`area-project.pdf`, Authentication and delegated access). Better Auth is the team's choice: it needs its own comparison (Auth.js, Passport + JWT, Keycloak…) before the back-end matrix can score 'integration with Better Auth'."
