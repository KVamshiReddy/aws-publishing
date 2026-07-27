---
name: self-review
description: Review implementation against spec, architecture, and conventions. Use after completing a feature before committing.
disable-model-invocation: true
argument-hint: [feature name or description]
---

Review the $ARGUMENTS implementation.

Check against:
- Feature spec in docs/specs/
- Architecture docs in docs/architecture/
- CLAUDE.md conventions

For each issue found:
1. Severity: critical / warning / suggestion
2. File and line
3. What's wrong
4. Proposed fix

Do NOT report style-only issues that a linter would catch.
