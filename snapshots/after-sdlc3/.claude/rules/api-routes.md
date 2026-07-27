---
globs:
  - "src/routes/**"
---

# API Route Standards

- Validate all input parameters before processing
- Use { error: "message" } format for all error responses
- Return 201 for POST creation, 204 for DELETE
- Never import data files directly — use store.js functions
