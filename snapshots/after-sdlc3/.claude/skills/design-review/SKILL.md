---
name: design-review
description: Review an architecture plan against its spec for scope, simplicity, and consistency. Use before Phase 3 handoff.
disable-model-invocation: true
argument-hint: [path to architecture plan]
---

Review the architecture plan at $ARGUMENTS against the spec in docs/specs/ and CLAUDE.md.

Check against these dimensions:
1. Scope — is in/out of scope boundary explicit relative to the spec?
2. Over-reach — did Claude add features not in the spec? List them.
3. Simplicity — is this the simplest design that meets the requirements?
   Flag: abstract factories for one implementation, unnecessary interfaces, speculative features.
4. Consistency — does the design follow existing codebase patterns?
5. Persistence — are all decisions in files, not just in conversation?

For each dimension:
- PASS if no issues
- FAIL with specific description if issues found

Fix any FAIL items in the architecture plan directly. Report what changed.
