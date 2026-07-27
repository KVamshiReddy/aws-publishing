---
name: validate-spec
description: Validate a feature spec against five quality dimensions (completeness, consistency, feasibility, traceability, risk) before architecture design.
disable-model-invocation: true
argument-hint: [path to spec file]
---

Read the spec at $ARGUMENTS and the requirements in requirements/.
Validate against these five dimensions:

1. Completeness — any acceptance criteria that aren't specific and testable? No 'TBD' placeholders.
2. Consistency — any contradictions or inconsistent terminology?
3. Feasibility — anything conflicting with the tech stack (Express.js, JSON file storage)?
4. Traceability — any spec item without a clear user story? No orphan requirements.
5. Risk — rate each capability as low/medium/high complexity.

For each dimension:
- PASS if no issues found
- FAIL with the specific issue and line/section if problems exist

Fix any FAIL issues in the spec file directly. Report what you changed.
