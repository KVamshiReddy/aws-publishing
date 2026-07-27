---
globs:
  - "**/*.test.js"
  - "tests/**"
---

# Testing Standards

- Always use describe/it pattern, never standalone test()
- Test file names must mirror source: src/foo.js → tests/foo.test.js
- Mock all external I/O (file system, network)
- Include at least one edge case per function
