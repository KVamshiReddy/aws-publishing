# User Stories — TaskFlow v2

**Derived from:** requirements/requirements.md  
**Last updated:** 2026-05-04

Each requirement with distinct deliverables is split into sibling stories. Dependencies between siblings are noted inline.

---

## MUST

### M1-A — Post a comment via API

**Requirement:** M1 (Task Comments: API)

> As an API consumer, I want to post a comment on a task so that I can record discussion alongside the task without modifying the task description.

**Acceptance criteria:**
1. `POST /api/tasks/:id/comments` with a valid `text` body returns `201` with the created comment object containing `id`, `text`, `author`, and `timestamp`
2. The created comment is persisted and appears in a subsequent `GET /api/tasks/:id/comments` response
3. `POST` to a non-existent task ID returns `404` with `{ "error": "Task not found" }`
4. `POST` with a missing or empty `text` field returns `400` with `{ "error": "text is required" }`
5. A request without the `x-api-key` header returns `401`

**Not included in this story:** Editing a posted comment, deleting a comment, paginating comments, posting replies to a comment (see C2-A).

**Depends on:** M1-B (persistence in AC2 is verified via GET)

---

### M1-B — Retrieve comments via API

**Requirement:** M1 (Task Comments: API)

> As an API consumer, I want to retrieve all comments for a task so that I can display or process them in my application.

**Acceptance criteria:**
1. `GET /api/tasks/:id/comments` returns `200` with an array of comment objects
2. Each comment object includes `id`, `text`, `author`, and `timestamp`
3. Comments are ordered by timestamp ascending (oldest first)
4. `GET` for a task with no comments returns `200` with an empty array `[]`
5. `GET` for a non-existent task ID returns `404` with `{ "error": "Task not found" }`

**Not included in this story:** Filtering or sorting comments by field, pagination, threaded or nested comment retrieval (see C2-A).

---

### M2-A — View comments in the task detail panel

**Requirement:** M2 (Task Comments: UI)

> As an engineer, I want to see all comments on a task when I open it on the kanban board so that I can read the discussion without leaving the board or calling the API directly.

**Acceptance criteria:**
1. Clicking a task card on the kanban board opens a task detail view that contains a comments section
2. Each comment displays the author's name, a timestamp, and the comment text
3. Comments are listed in ascending chronological order (oldest at top)
4. A task with no comments shows the text "No comments yet" in the comments section
5. After a new comment is submitted via the add-comment input (M2-B), it appears in the list without a full page navigation or browser reload

**Not included in this story:** The add-comment input itself (see M2-B), threading UI (deferred to C2-B), editing or deleting comments from the panel.

**Depends on:** M1-A, M1-B (panel reads from and writes to the comments API)

---

### M2-B — Add a comment from the task detail panel

**Requirement:** M2 (Task Comments: UI)

> As an engineer, I want to add a comment to a task from the task detail panel so that I can contribute to discussion without using the API directly.

**Acceptance criteria:**
1. The task detail panel contains a text input area and a labelled submit button for posting a comment
2. Submitting a non-empty comment adds it to the comment list and resets the input field to empty
3. The new comment displays the current user's display name and a timestamp within one minute of the time the submit button was clicked
4. Clicking submit with an empty input field does not send a request — the submit button is disabled when the field is empty, or a visible validation message is shown beneath the field
5. If the API call returns a non-2xx response, an error message is displayed in the panel and the text the user typed is preserved in the input field

**Not included in this story:** Editing or deleting a submitted comment, rich-text formatting, file attachments.

**Depends on:** M2-A (comments section must exist before the add-comment interaction can be placed within it)

---

### M3 — Safe error responses

**Requirement:** M3 (Suppress Stack Traces from Error Responses)

> As an API consumer, I want error responses to contain only structured messages so that no server internals are exposed through the API.

**Acceptance criteria:**
1. Sending a request with an invalid JSON body (e.g., `{bad json`) returns `400` with a `{ "error": "..." }` body; the response body contains no Node.js stack trace, file path, or property name from the server source
2. Triggering an unhandled server error (e.g., referencing an undefined variable in a route handler) returns `500` with `{ "error": "Internal server error" }` and no stack or source detail in the body
3. The response body for every error condition on every existing endpoint contains only the `{ "error": "..." }` shape — no extra `stack`, `trace`, or `detail` fields
4. The same suppression applies to the comments endpoints added in M1

**Not included in this story:** What the server logs internally — suppression applies to response bodies only, not to server-side logs.

---

## SHOULD

### S1 — Reject invalid input with field-level errors

**Requirement:** S1 (Input Validation: Reject Invalid Fields with Structured Errors)

> As an API consumer, I want required fields to be validated before a record is created or updated so that I receive a clear error message rather than a silently corrupt record.

**Acceptance criteria:**
1. `POST /api/tasks` with no `title` field returns `400` with `{ "error": "title is required" }` and no task record is written to the store
2. `POST /api/tasks` with `title: null` returns `400` — the record is not created
3. The error body names the specific invalid field (e.g., `"title is required"`, not `"Bad request"`)
4. `POST /api/tasks` with all required fields present and valid returns `201` with the created task object
5. Validation runs on `POST`, `PUT`, and `PATCH` endpoints across all routes — not only task creation

**Not included in this story:** Defining the full required-field list for every endpoint — that is specified per-endpoint in the implementation spec. This story covers the enforcement mechanism and the error shape.

---

### S2 — Consistent error response format

**Requirement:** S2 (Consistent Error Response Format)

> As an API consumer, I want all error responses to follow the same JSON structure with appropriate HTTP status codes so that I can handle errors without special-casing each endpoint.

**Acceptance criteria:**
1. Every error response body has the shape `{ "error": "descriptive message" }` with no additional fields and no alternative shapes used anywhere in the API
2. A request for a resource that does not exist returns `404`, not `200` or `500`
3. A request that fails validation returns `400`, not `500`
4. A request to an undefined route (e.g., `GET /api/nonexistent`) returns `404` with `{ "error": "Not found" }` — not an HTML Express error page
5. No endpoint returns a `text/plain` or `text/html` body for any error condition

**Not included in this story:** Which specific status code each endpoint returns for each error type — that is S1's concern and the per-endpoint spec. This story covers the shape and format contract.

---

### S3 — Reject oversized request bodies

**Requirement:** S3 (Payload Size Limits)

> As a compliance officer, I want the API to reject request bodies that exceed a configured size limit so that the server cannot be exploited with large payloads and the service passes the Feb 28 security review.

**Acceptance criteria:**
1. A request body larger than the configured limit returns `413` with `{ "error": "Payload too large" }` and no application logic runs (no record is created or modified)
2. A request body at exactly one byte under the configured limit is accepted and returns the same response it would without a size check
3. After receiving and rejecting an oversized request, a normal-sized request to the same endpoint returns its expected response — the server is not in a crashed or unresponsive state

**Not included in this story:** The specific size limit value — that is an open question in requirements.md (open question 3) to be resolved before sprint 2. This story specifies the enforcement behavior, not the threshold.

---

### S4 — Rate limit API requests

**Requirement:** S4 (Rate Limiting)

> As a compliance officer, I want API requests to be rate-limited per client so that the service is protected from abuse and satisfies the Feb 28 security review requirement.

**Acceptance criteria:**
1. A client that sends more requests than the configured per-window threshold receives `429` with `{ "error": "Too many requests" }` for each request beyond the threshold within that window
2. The `429` response includes a `Retry-After` header containing the number of seconds until the client's window resets
3. After the window resets, a request from the same client receives a normal response, not a `429`
4. A client that stays within the threshold receives the same HTTP status code on each request as it would if no rate limiter were present

**Not included in this story:** The specific rate limit threshold and window duration — to be decided in spec. Whether `GET /api/health` is exempt from rate limiting — to be decided in spec.

---

### S5 — No credentials in source or responses

**Requirement:** S5 (Remove Hardcoded Credentials / Move to Environment Variables)

> As a compliance officer, I want application credentials to be loaded from environment variables and never appear in API responses so that the service passes the Feb 28 security review.

**Acceptance criteria:**
1. No API response body contains a credential value — API key, password, token, or secret string
2. Every credential the application uses at runtime is read from an environment variable, not a source file
3. Starting the server without a required environment variable set causes the process to exit before accepting connections and prints a message identifying the missing variable by name
4. Running `grep -rn` for the known credential strings against the project source returns no matches in committed files

**Not included in this story:** Auditing git history for previously committed credential values — that is a separate remediation task. Rotating any credentials that may have already been exposed.

---

## COULD

### C1 — @mention teammates in comments

**Requirement:** C1 (@Mentions in Comments)  
**Status:** Deferred to v3

> As a team member, I want to @mention a colleague in a comment so that they are aware of the discussion and can respond.

**Acceptance criteria:**
1. Typing `@` followed by at least one character in the comment input displays a dropdown of matching team members
2. Selecting a team member from the dropdown inserts a structured mention token (e.g., `{ type: "mention", userId: "u-abc123" }`) rather than plain `@name` text
3. Mention tokens render with a visual highlight (distinct background or colour) in the comments panel — distinguishable from surrounding plain text
4. The `GET /api/tasks/:id/comments` response preserves mention tokens in the comment body so API consumers can identify and act on them

**Not included in this story:** Notification delivery to mentioned users — notification channel (in-app, email, push) is deferred and will be scoped as a separate story when C1 enters active planning.

**Depends on:** M1-A, M1-B, M2-A, M2-B

---

### C2-A — API support for comment threading

**Requirement:** C2 (Threaded Comment Discussions)  
**Status:** Deferred to v3

> As an API consumer, I want to post a reply to a specific comment and retrieve the parent-child structure so that I can build a threaded display without client-side inference.

**Acceptance criteria:**
1. `POST /api/tasks/:id/comments` accepts an optional `parentId` field; when present and valid, the created comment is stored as a child of the referenced comment
2. `POST` with a `parentId` that does not exist returns `404` with `{ "error": "Parent comment not found" }`
3. `GET /api/tasks/:id/comments` returns each comment with a `parentId` field — `null` for top-level comments, the parent's `id` for replies
4. Nesting is one level deep only — a reply may not itself have a `parentId` set; attempting to do so returns `400`

**Not included in this story:** The UI for displaying or composing threaded replies (see C2-B).

**Depends on:** M1-A, M1-B

---

### C2-B — Threaded comment display in the UI

**Requirement:** C2 (Threaded Comment Discussions)  
**Status:** Deferred to v3

> As a team member, I want to reply to a specific comment in the UI and see replies visually grouped under their parent so that related exchanges are easy to follow.

**Acceptance criteria:**
1. Each top-level comment in the comments panel has a "Reply" button that opens a text input scoped to that comment
2. Submitting text via a reply input creates a reply via the API (M1-A / C2-A) and closes the reply input
3. Replies are rendered indented beneath their parent comment — visually distinct from top-level comments
4. Top-level comments and their replies are visually separated from other top-level threads

**Not included in this story:** Replying to a reply (nesting is one level deep per C2-A AC4).

**Depends on:** M2-A, M2-B, C2-A

---

### C3 — Search and filter tasks

**Requirement:** C3 (Search/Filter)  
**Status:** Deferred to v3

> As a team member, I want to search or filter the task board so that I can find relevant work without scrolling the entire board.

**Acceptance criteria:**
1. A search input on the board filters the visible task cards to only those whose title contains the search string (case-insensitive)
2. Tasks can be filtered by at least one structured field — status, assignee, or label — via a control separate from the text search
3. Removing the search string or clearing the filter returns the board to showing all tasks
4. When the search or filter produces zero matches, the board shows the text "No tasks match" — no error state and no blank board

**Not included in this story:** Full-text search of task descriptions or comments, combined multi-field filtering, server-side search (filtering may be client-side).

---

## Out of Scope (v3)

The following are excluded from v2. They will be scoped in a future planning cycle.

- Notification delivery for @mentions — channel (in-app, email, push) to be decided when C1 enters active planning
- Comment editing or deletion
- Replies to replies (threading is one level deep per C2-A)
