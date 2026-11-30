# RULE: When announcing a change as "neutral here, beneficial there," NAME the axis that differs — otherwise the two halves of the sentence contradict each other

## Context

While proposing to move `ScanModule`/`TranscodingModule` out of `MediaModule` into
`AppModule` to silence ~75 lines of noise in the integration suite, I wrote to the user:

> "Nest builds **a single** container. A module reached through several paths is only
> instantiated once. Same module, reached, once. That's exactly why it's neutral."

then, in the same message, that the move would remove the ONNX adapter from ~60 graphs.

The user rightly pushed back: "you're literally telling me it only instantiates once,
so why would moving it up a level change anything?"

## Mistake made

Stated a property (module singleton) to justify **neutrality**, and an opposite
consequence to justify the **gain**, without ever naming the variable that changes
between the two: the **number and composition of graphs**. In prod there is a single
root graph that reaches everything — unchanged. In test there are ~120 partial graphs
assembled by hand, none of which is `AppModule` — and it's their **membership** that
changes, not the multiplicity of instantiations inside a single graph.

Both statements were true. Placed side by side without the axis, they read as a
contradiction, and the reader was right to refuse to sign off.

## Root cause

I reasoned about the right variable (graph membership) but argued with a different one
(number of instances per graph), because the singleton is the shortest argument to prove
neutrality in prod. In optimizing the demonstration of one half, I made the other half
incomprehensible.

This is a cousin of `fix-raisonnement-invariant-delegue-doit-etre-calcule.md`: there, a
correct analysis became false through paraphrasing; here, two correct statements become
unintelligible by omitting what connects them.

## Rule to apply

1. **Any proposition of the form "this changes nothing in X but changes everything in Y"
   must explicitly name the axis along which X and Y differ**, in the same sentence as the
   claim. Not "it's neutral because singleton" + "it removes 60 constructions," but "prod
   mounts ONE root graph that contains everything, before and after; tests mount N partial
   graphs, and it's their composition that changes."
2. **When two true statements read as a contradiction, that's a flaw in my
   demonstration, not in the reader's understanding.** Don't re-explain the same thing
   more forcefully: identify the hidden variable and bring it to the front.
3. **Re-read while looking for the apparent contradiction** before sending a
   justification that combines "neutral" and "massive gain." If an attentive reader can
   pit my sentence A against my sentence B, they will — and they'll be right to block.
4. Also applies to sub-agent briefs and PR descriptions: a justification that
   contradicts itself on the surface will either be rejected or applied wrong.

## Example

- ❌ **Before (incorrect)**: "Nest modules are singletons, the module is only
  instantiated once → it's neutral. And ~60 specs stop building the ONNX adapter."
  (The reader: "if it's once, why would moving it up change anything?")
- ✅ **After (correct)**: "'Instantiated once' holds **per container**. What the move
  changes isn't the number of instantiations within a graph, it's **which graphs contain
  the module**. Prod mounts a single graph, the root, which reaches it before and after —
  neutral. Tests mount ~120 partial graphs, none of which is `AppModule`: the module drops
  out of them entirely."
