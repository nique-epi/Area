# RULE: Validate a config/artifact against the VERSION the target actually runs — never against "whatever recent image is lying around"

## Context

PR #60 (Docker/Ansible deployment). The nginx template used `http2 on;`,
a directive introduced in **nginx 1.25.1**. My validation: `nginx -t` in
`nginx:alpine` (1.27+) → green. But the real targets (Ubuntu LTS) ship
nginx **1.18** (22.04) or **1.24** (24.04), where `http2 on;` is an unknown
directive → `nginx -t` fails → the playbook would have broken the reverse proxy on
both machines on the first real run. Discovered only during the big review
requested by the user, while checking the minimum version of each
directive.

## Mistake made

Having concluded "nginx config validated" from an `nginx -t` run in a
recent image chosen for convenience (the one in the local cache), without checking that
the **version** of the validating tool matched that of the target machines.
The gate was green, but it wasn't measuring reality.

## Root cause

Confusion between "the tool accepts my config" and "the version of the tool that
prod runs accepts my config". Config surfaces (nginx directives,
compose options, CLI flags…) evolve between versions; a more recent
validator accepts constructs that the target rejects (and vice versa). Same
family of error as `fix-execution-worktree-node-modules-remonte-au-parent`
(local gate ≠ CI) and as Jinja harness ≠ Ansible settings: a verification
environment that diverges from the execution environment produces lying gates.

## Rule to apply

1. **Before validating a config with a containerized/local binary, establish the
   version the TARGET runs** (target distro package: `rmadison`, Ubuntu/Debian
   packages doc, or `ssh target '<bin> -v'` when the machine exists) and
   validate with **that exact version** (image tagged `nginx:1.18`, not `latest`).
2. **For every "modern" directive/option used, check its introduction
   version** in the official docs before adopting it, and prefer
   syntax compatible with the oldest version in the fleet (here
   `listen 443 ssl http2;` rather than `http2 on;`), with a comment dating
   the choice.
3. **State the validated version in the report**: "`nginx -t` green" doesn't mean
   anything; "`nginx -t` green on 1.18 (= target Ubuntu 22.04) and 1.31" is
   a result. If version parity couldn't be tested (image
   unavailable…), say so explicitly instead of letting people believe in a fully
   green result.
4. Generalization: any validator (compose, ansible, node, ffmpeg…) used
   for a gate must be **at the version of the execution environment** or the
   divergence must be documented as a residual risk.

## Example

- ❌ **Before (incorrect)**: `docker run nginx:alpine nginx -t` (1.27+) → green →
  "config validated"; the Ubuntu 22.04 target (nginx 1.18) rejects `http2 on;`.
- ✅ **After (correct)**: the nginx docs date `http2 on;` to 1.25.1; the fleet is
  on 1.18/1.24 → syntax `listen 443 ssl http2;` + comment "revisit when
  the fleet reaches 1.25" + validation on `nginx:1.18` **and** a
  recent version, versions cited in the report.
