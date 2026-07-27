# Stakeholder Notes — TaskFlow v2 Planning

**Source:** Zoom auto-transcript, January 25, 2025  
**Participants:** Sarah Chen (Product Lead), Priya Patel (Customer Success), Marcus Rivera (Engineering Lead), James Okonkwo (Senior Dev)

---

## Task Comments

**Requested by:** Priya Patel [Source: meeting/Priya], backed by Sarah Chen, Marcus Rivera, James Okonkwo  
**Priority:** MUST — sprint 1, renewal blocker

Acme ($240K ARR renewal in March) and Bright Labs and Meridian have all asked for comments. The Acme ask is an explicit ultimatum:

> "no comments, no renewal." — Rachel Torres (Acme), as relayed by Priya

**Scope — agreed:**
- Text-only comments on tasks (no threading, no @mentions — deferred to v3)
- Each comment has author and timestamp
- API: POST and GET comments per task
- UI: comments panel below task detail, visible from kanban when clicking a task
- Comments stored as either a new array on each task object or a separate collection keyed by task ID (James flagged both options; not yet decided)

**Effort estimate:** ~2 days [Source: meeting/James]

**Open question:** Array-on-task vs. separate collection — no decision recorded.

---

## Input Validation & Error Handling

**Requested by:** Bright Labs (via Devon, name only — no last name recorded) [Source: meeting/Marcus], Sarah Chen raised it  
**Priority:** SHOULD — unit 2, ships right after comments

Devon from Bright Labs actually said validation was their top ask, but Marcus chose to flip the order:

> "we'd love comments too, but fix validation first." — Devon (Bright Labs), as relayed by Marcus

**Marcus's reasoning for deferring:** "Ship comments first because it's the revenue driver, then do validation as unit 2. The validation work is mostly middleware — it doesn't block comments."

**What's wanted:**
- Proper HTTP status codes
- Field-level input validation
- Consistent error response format across all endpoints

**Contradiction / unresolved tension:** Bright Labs explicitly asked for validation *before* comments. Product overrode this based on revenue priority (Acme renewal). If Bright Labs renewal timing matters, this order may need revisiting.

**Silver lining noted by James:** New comments endpoints can be built with proper validation from day one, so some of the work happens naturally in unit 1.

---

## Auth Hardening & Rate Limiting

**Requested by:** implied by team; not attributed to a specific customer  
**Priority:** COULD — unit 3, "this cycle" but lowest priority among the three

**What's wanted:**
- Move credentials out of code and into environment variables
- Add rate limiting

**No strong advocate recorded.** Sarah listed it but no one pushed for it. No external customer urgency cited.

---

## Development Process

**Requested by:** Marcus Rivera and James Okonkwo [Source: meeting/Marcus, meeting/James]  
**Priority:** Non-negotiable — applies to all units

> "Whatever we build, tests from day one. TDD. No more shipping without tests." — Marcus

> "Let's write the spec BEFORE we code this time. The last feature was designed mid-PR and it showed." — James

**Agreed:**
- Spec written before implementation begins (action item from this meeting)
- Tests written before/alongside code (TDD)

**Subtext:** The "last feature designed mid-PR" comment implies a prior incident where late design caused problems. Worth asking James what that feature was before starting.

---

## Deferred to v3

- @mentions in comments
- Threaded discussions
- Search and filter

No timeline given. Priya framed @mentions/threading as "later" without commitment.

---

## Delivery Timeline

| Unit | Scope | Priority | Sprint |
|------|-------|----------|--------|
| 1 | Task comments (API + UI) | MUST | Sprint 1 |
| 2 | Input validation + error format | SHOULD | Sprint 2 |
| 3 | Auth hardening + rate limiting | COULD | Sprint 3 |

Hard external deadline: Acme renewal in March (~3 sprints out from Jan 25).

---

## Open Questions

1. Comments storage: array on task object vs. separate collection — not decided
2. Bright Labs may be unhappy with validation being deprioritized — Priya said she'd manage messaging, but no confirmation from Devon
3. What was the "last feature designed mid-PR" James referenced? May inform how detailed the spec needs to be
4. Who owns writing the spec? Action item was recorded but not assigned
