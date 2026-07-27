# TaskFlow v2 Requirements

**Sources:** Planning meeting Jan 25 2025, beta customer feedback Dec 2024 – Jan 2025  
**Customers:** Acme Corp ($240K ARR), Bright Labs ($36K ARR), Meridian Health ($85K ARR)  
**Hard deadlines:** Feb 15 (Acme renewal decision), Feb 28 (Meridian compliance review)  
**Last updated:** 2026-05-03

---

## MUST

### M1 — Task Comments: API

Text comments on tasks, accessible via new API endpoints.

- `POST /api/tasks/:id/comments` — create a comment; body contains comment text
- `GET /api/tasks/:id/comments` — retrieve all comments for a task
- Each comment stores: text, author, timestamp
- Text-only; no @mentions, threading, or rich formatting in this version

**Who asked:**
- Acme Corp / Rachel Torres [Zendesk/Acme #4782, Slack/Acme]: explicit renewal ultimatum — *"Without comments, we can't replace our current tool"* — decision date **Feb 15**
- Meridian Health / Dr. Lisa Huang [Email/Meridian]: wants it for clinical team patient-note documentation
- Bright Labs / Devon Park [Slack/BrightLabs]: wants it, but lower priority than validation for them
- All four internal stakeholders [meeting/all]: unanimous, sprint 1

**Rationale:** $240K ARR renewal with a named decision date. Three customers asking independently. Consensus across all stakeholders. No ambiguity here.

**Open question:** Comments stored as array on task object vs. separate collection keyed by task ID — not decided. Resolve in spec before implementation.

---

### M2 — Task Comments: UI

Comments panel in the task detail view, reachable by clicking a task on the kanban board.

- Display existing comments (author name, timestamp, text) in chronological order
- Input area to add a new comment
- No threading UI in this version

**Who asked:**
- Sarah Chen [meeting/Sarah]: captured as explicit scope — *"Visible in the kanban board when you click a task"*
- Acme Corp / Rachel Torres [Zendesk/Acme #4782]: use case is *"engineers discuss tasks"* — implies they need to see comments, not just store them via API

**Rationale:** API alone doesn't satisfy Acme's use case. Their engineers need to read and write comments without calling the API directly.

---

### M3 — Suppress Stack Traces from Error Responses

Error responses must never include stack traces, internal file paths, or raw exception messages.

**Who asked:**
- Acme Corp / Rachel Torres [Slack/Acme]: *"got a 500 with a stack trace showing server paths. Not great."* — understated, but this is a $240K deal
- Meridian Health / Compliance Team [Zendesk/Meridian #4823]: formal compliance finding, must be resolved before **Feb 28**
- Bright Labs / Devon Park [Email/BrightLabs]: currently seeing `500: Cannot read properties of undefined` — internal exception leaking to API consumers

**Rationale:** Elevated from SHOULD to MUST. All three customers have flagged it independently. It is a security issue (path disclosure), a compliance finding with a hard deadline, and likely a one-line fix (strip error details in production). There is no good reason to defer this alongside the larger validation overhaul.

*Conflict note:* The planning meeting grouped this implicitly under unit 2 (validation). Customer data shows it affects all three customers now and has a hard Feb 28 compliance deadline. Treating it as a standalone MUST so it doesn't slip if validation work expands in scope.

---

## SHOULD

### S1 — Input Validation: Reject Invalid Fields with Structured Errors

All API endpoints must validate required fields before processing. Invalid or missing fields must return a `400` response with a field-level error payload (e.g., `{ "error": "title is required" }`). A task must not be created with `title: null` or other missing required fields.

**Who asked:**
- Bright Labs / Devon Park [Email/BrightLabs, Slack/BrightLabs]: active blocker — *"If every API call is a guessing game, we'll evaluate alternatives."* Specific confirmed bug: task created with `title: null`, crashed their UI
- Meridian Health / Compliance Team [Zendesk/Meridian #4823]: formal compliance finding — accepted 10MB payload, no size limits
- Acme Corp / Rachel Torres [Slack/Acme]: mentioned; not their primary complaint
- Marcus Rivera + Sarah Chen [meeting]: unit 2 scope, *"Proper status codes, field validation, consistent error responses"*

**Rationale:** Two customers (Bright Labs, Meridian) treat this as a blocker. Bright Labs is actively threatening to evaluate alternatives. The planning meeting deprioritized it behind comments on revenue grounds — that reasoning holds, but the Feb 28 Meridian compliance deadline means this cannot slip to sprint 3.

*Conflict note:* Devon Park (Bright Labs) explicitly asked for validation *before* comments. Internal team overrode this to protect the Acme Feb 15 renewal. Decision stands — comments ship first — but validation must follow immediately in sprint 2, not sprint 3.

---

### S2 — Consistent Error Response Format

All endpoints must return errors in a uniform `{ "error": "message" }` JSON format with appropriate HTTP status codes (`400`, `404`, `422`, etc.). No endpoint should return a raw exception or an inconsistently shaped error body.

**Who asked:**
- Bright Labs / Devon Park [Email/BrightLabs]: *"We need proper 400 status codes and field-level errors"* — building their own UI on top of the API; inconsistent errors are breaking their product
- Marcus Rivera [meeting]: *"Consistent error responses"* — captured as explicit unit 2 deliverable

**Rationale:** Directly enables Bright Labs's integration use case. Low additional effort alongside S1 (same middleware pass). Apply to new comments endpoints from day one per James's suggestion.

---

### S3 — Payload Size Limits

The server must enforce a maximum request body size. Requests exceeding the limit must be rejected with a `413` response before processing.

**Who asked:**
- Meridian Health / Compliance Team [Zendesk/Meridian #4823]: formal compliance finding — *"Accepted 10MB payload"*; hard deadline **Feb 28**

**Rationale:** Named compliance finding with a hard external deadline. Technically simple (one middleware config). Kept as SHOULD rather than MUST because it is Meridian-only and does not directly affect the Feb 15 Acme date — but it must land before Feb 28.

---

### S4 — Rate Limiting

The API must enforce rate limits to prevent abuse. Requests exceeding the threshold should receive a `429` response.

**Who asked:**
- Meridian Health / Compliance Team [Zendesk/Meridian #4823]: formal compliance finding, one of four items blocking expansion to 50 clinical seats; hard deadline **Feb 28**

**Rationale:** Upgraded from COULD (planning meeting) to SHOULD based on Meridian compliance data. Only one customer has flagged it, but it is a named compliance finding with a hard deadline, and the 50-seat expansion is real revenue. Not elevated to MUST because it does not affect the Feb 15 Acme date.

---

### S5 — Remove Hardcoded Credentials / Move to Environment Variables

Any credentials currently hardcoded in source code or appearing in API responses must be moved to environment variables. No credential material should be returned in any API response.

**Who asked:**
- Meridian Health / Compliance Team [Zendesk/Meridian #4823]: *"Possible hardcoded credentials in responses"* — flagged as compliance finding; hard deadline **Feb 28**
- Planning meeting [meeting/Sarah]: listed as unit 3 scope

**Rationale:** Upgraded from COULD to SHOULD based on Meridian compliance data. The word "possible" in their report means the scope is unconfirmed — this needs investigation first. Systemic security risk regardless of which customer flagged it.

**Action required before sprint:** Confirm what credentials Meridian is seeing in responses. Check whether this is a config exposure, auth token leakage, or something else.

---

## COULD

### C1 — @Mentions in Comments

Allow users to @mention other users within a comment.

**Who asked:** Priya Patel [meeting/Priya]: *"we can add @mentions and threading later"*

**Rationale:** Deferred by internal consensus. No customer explicitly requested it in beta feedback. v3.

---

### C2 — Threaded Comment Discussions

Allow replies to comments, forming a thread.

**Who asked:** Raised and immediately deferred in planning meeting [meeting/Marcus, meeting/Priya]

**Rationale:** Agreed out of scope for v2. v3.

---

### C3 — Search and Filter

Search tasks or filter by status, assignee, or other fields.

**Who asked:** Mentioned in planning meeting as deferred [meeting/Sarah]

**Rationale:** No customer urgency in beta feedback. v3.

---

## Out of Scope (v3)

- @mentions, threaded discussions (C1, C2)
- Search and filter (C3)
- Notification system for comments
- Comment editing or deletion

---

## Non-Functional Requirements

Constraints on how we build — not user-facing features. Not represented as user stories.

- **Spec before code:** A written spec must exist before implementation begins on any unit. Action owner unassigned as of Jan 25 — needs an owner. [meeting/James: *"The last feature was designed mid-PR and it showed."*]
- **TDD:** Tests written before or alongside code, not after. [meeting/Marcus: *"Tests from day one. No more shipping without tests."*]
- **Validation on new endpoints from day one:** Comments endpoints (M1) must have input validation and structured error responses applied during initial implementation — do not retrofit. [meeting/James]

---

## Open Questions

1. **Comments storage** — array on task object vs. separate collection? Resolve in spec before sprint 1.
2. **Hardcoded credentials** — what exactly is Meridian seeing in responses? Needs investigation before scoping S5.
3. **Payload limit value** — what max size is appropriate? (10MB is clearly too large; 1MB? 100KB?)
4. **Acme grace window** — if comments slip past Feb 15, is the renewal lost or is there flexibility?
5. **Bright Labs churn risk** — how seriously should "evaluate alternatives" be read? Check with CS before finalizing sprint 2 timeline.
6. **Spec owner** — who writes the comments spec? Unassigned from planning meeting.

---

## Changelog

### 2026-05-04 — Added Non-Functional Requirements section; stories derived
- Renamed "Process Requirements" to "Non-Functional Requirements" to clarify these are build constraints, not user stories
- User stories written to requirements/stories.md; each named deliverable in M1 and M2 is a separate sibling story

### 2026-05-03 — Initial creation
- Created from planning meeting (Jan 25 2025) and beta customer feedback (Dec 2024 – Jan 2025)
- M3 (stack trace suppression) elevated to MUST: customer data shows all three beta customers affected; Meridian compliance finding adds hard Feb 28 deadline
- S3 (payload limits), S4 (rate limiting), S5 (credentials) elevated from COULD to SHOULD: Meridian compliance findings with hard Feb 28 deadline not reflected in planning meeting notes
- Confirmed two hard external deadlines: Feb 15 (Acme) and Feb 28 (Meridian) — planning notes only captured the Acme date
- Validation order conflict noted inline on S1: Bright Labs asked for validation before comments; internal team overrode for Acme revenue reasons; decision preserved but rationale documented
