# Raw Beta Feedback — TaskFlow v1
## Zendesk, Slack, email | Dec 2024 – Jan 2025

---

## Acme Corp ($240K ARR) — Rachel Torres, Eng Manager

**Zendesk #4782 — Dec 12:**
We're evaluating TaskFlow for 200+ engineers. Task management is solid but we NEED comments. Our engineers discuss tasks in Slack then manually update descriptions — we're losing context constantly. Without comments, we can't replace our current tool. Renewal decision is Feb 15. This is a blocker.

**Slack — Jan 3:**
Happy new year! Any update on comments? Also — we sent a malformed request yesterday and got a 500 with a stack trace showing server paths. Not great.

---

## Bright Labs ($36K ARR) — Devon Park, CTO

**Email — Dec 20:**
Love the product but error handling is unusable. Invalid data returns `500: Cannot read properties of undefined`. We need proper 400 status codes and field-level errors. We're building our project management UI on top of TaskFlow — if every API call is a guessing game, we'll evaluate alternatives.

**Slack — Jan 8:**
Created a task with no title and it succeeded with `title: null`. Our UI crashed rendering it. Please add basic validation. Also — we'd love comments too, but fix validation first.

---

## Meridian Health ($85K ARR) — Dr. Lisa Huang, CTO

**Zendesk #4823 — Jan 5 (Compliance Team):**
Security review findings: (1) No input validation — accepted 10MB payload, (2) Stack traces in errors, (3) No rate limiting, (4) Possible hardcoded credentials in responses. Need remediation before Feb 28 security review.

**Email — Jan 12 (Dr. Huang):**
The compliance findings are blocking our expansion to the clinical team (50 seats). We like the product — core CRUD is exactly right for clinical staff. Just need security cleaned up. And if you're taking feature requests: our clinical team would love task comments for documenting patient-related notes.

---

## Pattern Summary

| Request | Acme | Bright Labs | Meridian | Signal |
|---------|------|-------------|----------|--------|
| Task comments | BLOCKER | Want | Want | Revenue driver — Acme renewal |
| Input validation | Mentioned | BLOCKER | BLOCKER | Technical foundation |
| Better errors | Want | BLOCKER | Want | Developer experience |
| Rate limiting | — | — | BLOCKER | Security/compliance |
