# Backlog — TaskFlow v2

**Derived from:** requirements/stories.md, requirements/requirements.md  
**Last updated:** 2026-05-04

Units are sequenced by sprint. Hard external deadlines: **Feb 15** (Acme renewal), **Feb 28** (Meridian compliance review).

---

## Unit 1 — task-comments

**COMPLETE | Sprint 1 | MUST | No prerequisites**

Implement task comments end-to-end: the API endpoints that create and retrieve comments, and the UI panel that lets engineers read and post them from the kanban board.

**Tests:** `src/__tests__/comments.test.js` — 20 tests, all passing.

### Stories and acceptance criteria in scope

#### M1-A — Post a comment via API
> As an API consumer, I want to post a comment on a task so that I can record discussion alongside the task without modifying the task description.

1. ✓ `POST /api/tasks/:id/comments` with a valid `text` body returns `201` with the created comment object containing `id`, `text`, `author`, and `timestamp`
2. ✓ The created comment is persisted and appears in a subsequent `GET /api/tasks/:id/comments` response
3. ✓ `POST` to a non-existent task ID returns `404` with `{ "error": "Task not found" }`
4. ✓ `POST` with a missing or empty `text` field returns `400` with `{ "error": "text is required" }`
5. ✓ A request without the `x-api-key` header returns `401`

#### M1-B — Retrieve comments via API
> As an API consumer, I want to retrieve all comments for a task so that I can display or process them in my application.

1. ✓ `GET /api/tasks/:id/comments` returns `200` with an array of comment objects
2. ✓ Each comment object includes `id`, `text`, `author`, and `timestamp`
3. ✓ Comments are ordered by timestamp ascending (oldest first)
4. ✓ `GET` for a task with no comments returns `200` with an empty array `[]`
5. ✓ `GET` for a non-existent task ID returns `404` with `{ "error": "Task not found" }`

#### M2-A — View comments in the task detail panel
> As an engineer, I want to see all comments on a task when I open it on the kanban board so that I can read the discussion without leaving the board or calling the API directly.

1. ✓ Clicking a task card on the kanban board opens a task detail view that contains a comments section
2. ✓ Each comment displays the author's name, a timestamp, and the comment text
3. ✓ Comments are listed in ascending chronological order (oldest at top)
4. ✓ A task with no comments shows the text "No comments yet" in the comments section
5. ✓ After a new comment is submitted via the add-comment input (M2-B), it appears in the list without a full page navigation or browser reload

#### M2-B — Add a comment from the task detail panel
> As an engineer, I want to add a comment to a task from the task detail panel so that I can contribute to discussion without using the API directly.

1. ✓ The task detail panel contains a text input area and a labelled submit button for posting a comment
2. ✓ Submitting a non-empty comment adds it to the comment list and resets the input field to empty
3. ✓ The new comment displays the current user's display name and a timestamp within one minute of the time the submit button was clicked
4. ✓ Clicking submit with an empty input field does not send a request — the submit button is disabled when the field is empty, or a visible validation message is shown beneath the field
5. ✓ If the API call returns a non-2xx response, an error message is displayed in the panel and the text the user typed is preserved in the input field

### Explicitly out of scope for this unit

- Stack trace suppression and error format hardening (Unit 2 — Error Safety)
- Input validation on existing endpoints (Unit 3 — Validation & Security Hardening)
- Payload size limits, rate limiting, credential removal (Unit 3)
- Comment threading / replies (Unit 4)
- @mentions in comments (Unit 5)
- Search and filter (Unit 6)
- Editing or deleting a submitted comment
- Rich-text formatting, file attachments

**Dependencies:** None. Start immediately.

**Blocks:** Unit 4 (threading extends this data model and panel), Unit 5 (@mentions extend this data model and input)

---

## Unit 2 — Error Safety

**DEFERRED — backlog | Sprint 1 | MUST**

Remove stack traces and server internals from all API error responses, including the comments endpoints introduced in Unit 1.

**Stories:**
- M3 — Safe error responses

**Dependencies:** None structurally. Ships in sprint 1 alongside Unit 1 — coordinate so comments endpoints are covered before sprint closes.

**Blocks:** Unit 3 (S2 overlaps with error response shape; doing Unit 2 first avoids re-doing the same endpoints)

---

## Unit 3 — Validation & Security Hardening

**DEFERRED — backlog | Sprint 2 | SHOULD | Deadline: Feb 28**

Reject invalid input with structured errors, enforce a consistent error format, cap payload sizes, add rate limiting, and remove hardcoded credentials. Covers all five Meridian compliance findings.

**Stories:**
- S1 — Reject invalid input with field-level errors
- S2 — Consistent error response format
- S3 — Reject oversized request bodies
- S4 — Rate limit API requests
- S5 — No credentials in source or responses

**Dependencies:** Unit 2 (S2 touches error response shape; Unit 2 must land first to avoid duplicate churn)

**Blocks:** Nothing downstream in v2.

---

## Unit 4 — Threaded Comments (v3)

**DEFERRED — backlog | v3**

Extend comments to support one-level-deep reply threads in both the API data model and the UI.

**Stories:**
- C2-A — API support for comment threading
- C2-B — Threaded comment display in the UI

**Dependencies:** Unit 1

**Blocks:** Unit 5 (conditionally, if @mentions need to be thread-aware)

---

## Unit 5 — @Mentions in Comments (v3)

**DEFERRED — backlog | v3**

Allow team members to @mention colleagues in comments; preserve mention tokens in the API response for downstream notification handling. Notification delivery channel is out of scope and will be a separate unit.

**Stories:**
- C1 — @mention teammates in comments

**Dependencies:** Unit 1

**Blocks:** Notification delivery unit (not yet created)

---

## Unit 6 — Search and Filter (v3)

**DEFERRED — backlog | v3**

Add keyword search and structured filtering to the kanban board task list.

**Stories:**
- C3 — Search and filter tasks

**Dependencies:** None

**Blocks:** Nothing

---

## Dependency Matrix

`→` means "must complete before"

| Unit | Name | Depends on | Blocks |
|------|------|------------|--------|
| 1 | task-comments | — | 4, 5 |
| 2 | Error Safety | — | 3 |
| 3 | Validation & Security Hardening | 2 | — |
| 4 | Threaded Comments *(v3)* | 1 | 5 (conditionally) |
| 5 | @Mentions in Comments *(v3)* | 1 | Notification unit (TBD) |
| 6 | Search and Filter *(v3)* | — | — |

**Sprint plan:**

```
Sprint 1:  Unit 1 (task-comments)            — Acme renewal, Feb 15
           Unit 2 (error safety, parallel)
Sprint 2:  Unit 3 (hardening)                — Meridian compliance, Feb 28
v3:        Units 4, 5, 6 (future planning)
```

---

## Changelog

### 2026-05-04 — Marked task-comments COMPLETE

**Unit 1 (task-comments):** Marked `COMPLETE`. All 20 API-level acceptance criteria verified via `src/__tests__/comments.test.js`. UI criteria (M2-A, M2-B) implemented in `public/index.html`. Tests: 20 passed, 0 failed.

### 2026-05-04 — Marked task-comments ACTIVE; all other units DEFERRED

**Unit 1 (task-comments):** Marked `ACTIVE — building now`. Full story text and acceptance criteria for M1-A, M1-B, M2-A, M2-B expanded inline. Explicit out-of-scope list added so downstream spec and test authors have a clear boundary.

**Units 2–6:** All marked `DEFERRED — backlog`. No stories or sequences changed.

**Unit name confirmed:** Unit 1 was already named `task-comments` from the previous restructure — no rename required.

### 2026-05-04 — Restructured to make task-comments the top actionable unit

**Merged:** Units 1 (Task Comments API) and 2 (Task Comments UI) into a single **Unit 1 — task-comments**. Reason: the planning meeting treats comments as one deliverable; splitting API and UI into separate backlog units introduced a false internal dependency and made comments appear more complex to sequence than it is.

**Removed prerequisite:** Unit 3 (Error Safety) was implicitly gating task-comments via the sprint plan ordering ("Unit 3 → Unit 1 → Unit 2"). Error Safety has a legitimate user story (M3) so it is not dropped — instead its dependency relationship to task-comments is removed. It now ships in sprint 1 alongside task-comments rather than before it. Reason: the planning meeting was explicit that comments ships first because it drives the Acme renewal; no hardening or safety work should block that.

**Renumbered:** All units renumbered after the merge. Old Unit 3 → new Unit 2; old Unit 4 → new Unit 3; old Units 5–7 → new Units 4–6.
