---
name: validate-route
description: "Validate an API route file against project conventions"
user-invocable: true
argument-hint: "<route-file-path>"
---

Validate the route file: $ARGUMENTS

Check against these standards:
1. All handlers validate input before processing
2. Error responses use { error: "message" } format
3. Correct HTTP status codes (201 create, 204 delete)
4. No direct file I/O — must use store.js functions
5. All async operations have error handling

Current project test status:
!npm test -- --watchAll=false 2>&1 | tail -5!
