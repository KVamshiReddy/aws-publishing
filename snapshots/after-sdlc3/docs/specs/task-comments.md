# Feature Spec: task-comments

**Status:** ACTIVE — building now  
**Unit:** Backlog Unit 1  
**Last updated:** 2026-05-04  
**Sources:** requirements/backlog.md (M1-A, M1-B, M2-A, M2-B), requirements/stories.md

---

## Description

Engineers at Acme Corp, Meridian Health, and Bright Labs all need to attach discussion to tasks. Currently they write notes in Slack and manually copy context into task descriptions, losing the thread of who said what and when. This feature adds text comments to tasks — each comment records the author and timestamp — accessible via two new API endpoints and a comments panel in the task detail UI.

Acme's renewal decision is **Feb 15**. This is the only unit in sprint 1 with a hard revenue deadline.

---

## Capabilities

### MUST
- `POST /api/tasks/:id/comments` — create a comment on an existing task
- `GET /api/tasks/:id/comments` — retrieve all comments for a task, oldest first
- Each comment stores: `id`, `text`, `author`, `timestamp`
- Both endpoints enforce the existing `x-api-key` auth header
- Comments panel visible in the task detail view (opened by clicking a task card)
- Comments panel displays: author name, timestamp, comment text per comment; ordered oldest at top
- Empty state: task with no comments shows "No comments yet"
- Add-comment input in the panel — text area + labelled submit button
- After a successful submit: comment appears in the list, input resets to empty, no full page reload

### SHOULD NOT (in this unit — deferred)
- Comment editing or deletion
- Rich-text formatting, markdown rendering, file attachments
- @mentions or mention autocomplete (Unit 5)
- Threaded replies / `parentId` field (Unit 4)
- Pagination or filtering of comments

### MUST NOT
- Create a task record or mutate any task field as a side-effect of posting a comment
- Accept a comment with a missing, null, or empty-string `text` field
- Accept a comment with a missing, null, or empty-string `author` field
- Return comments for a task ID that does not exist — must return `404`
- Expose stack traces or internal file paths in error responses from the new endpoints

---

## Acceptance Criteria

All criteria are verifiable by automated tests. AC-1 through AC-10 are API-level; AC-11 through AC-18 are UI-level.

### API — POST /api/tasks/:id/comments

**AC-1.** A `POST` request with header `x-api-key: taskflow-dev-key` and body `{ "text": "hello", "author": "u-001" }` to a valid task ID returns HTTP `201` and a JSON body with fields `id` (string, non-empty), `text` (`"hello"`), `author` (`"u-001"`), and `timestamp` (ISO 8601 string).

**AC-2.** After a successful `POST`, a `GET /api/tasks/:id/comments` request returns an array containing that comment with the same `id`, `text`, `author`, and `timestamp`.

**AC-3.** A `POST` to `/api/tasks/no-such-id/comments` returns HTTP `404` and body `{ "error": "Task not found" }`.

**AC-4.** A `POST` with body `{}` (no `text` field) returns HTTP `400` and body `{ "error": "text is required" }`. No comment is created.

**AC-5.** A `POST` with body `{ "text": "" }` (empty string) returns HTTP `400` and body `{ "error": "text is required" }`. No comment is created.

**AC-6.** A `POST` with body `{ "text": null }` returns HTTP `400` and body `{ "error": "text is required" }`. No comment is created.

**AC-6b.** A `POST` with body `{ "text": "hello" }` (missing `author`) returns HTTP `400` and body `{ "error": "author is required" }`. No comment is created.

**AC-6c.** A `POST` with a non-2xx response does not include a Node.js stack trace, file path, or internal property name in the response body.

**AC-7.** A `POST` without the `x-api-key` header returns HTTP `401`.

### API — GET /api/tasks/:id/comments

**AC-8.** A `GET` to a valid task ID with no comments returns HTTP `200` and body `[]`.

**AC-9.** A `GET` to a valid task ID that has two comments returns HTTP `200` and an array of exactly two objects, each containing `id`, `text`, `author`, and `timestamp`. The comment posted earlier appears at index `0`.

**AC-10.** A `GET` to `/api/tasks/no-such-id/comments` returns HTTP `404` and body `{ "error": "Task not found" }`.

### UI — Comments panel (view)

**AC-11.** Clicking a task card on the kanban board causes a task detail view to appear. That view contains an element with the text "Comments" or a comments section header.

**AC-12.** When the task has no comments, the comments section contains the text "No comments yet".

**AC-13.** When the task has comments, each comment renders the author's name, the comment text, and a timestamp. The comment posted earliest appears above the comment posted latest.

**AC-14.** After submitting a new comment via the add-comment input, the new comment appears in the list without a browser navigation event (i.e., `window.location.href` does not change and the page is not reloaded).

### UI — Add-comment input

**AC-15.** The task detail panel contains a `<textarea>` (or `<input type="text">`) and a submit button. The submit button has a visible text label (not only an icon).

**AC-16.** With the text input empty, either: (a) the submit button has the `disabled` attribute, or (b) clicking it does not send a network request to `POST /api/tasks/:id/comments`.

**AC-17.** After submitting a non-empty comment, the text input value is the empty string.

**AC-18.** If the `POST /api/tasks/:id/comments` request returns a non-2xx status, an error message is visible in the panel and the text input retains the text the user had typed.

---

## API Contract

### POST /api/tasks/:id/comments

**Auth:** `x-api-key: taskflow-dev-key` required on all requests.

**Request**
```
POST /api/tasks/:id/comments
Content-Type: application/json
x-api-key: taskflow-dev-key

{
  "text": "Confirmed with Rachel — use the SSO endpoint, not the legacy one.",
  "author": "u-001"
}
```

**Response — 201 Created**
```json
{
  "id": "c-3f2a1b4c",
  "text": "Confirmed with Rachel — use the SSO endpoint, not the legacy one.",
  "author": "u-001",
  "timestamp": "2025-02-10T14:23:00.000Z"
}
```

**Error responses**

| Condition | Status | Body |
|-----------|--------|------|
| `text` missing, null, or empty string | `400` | `{ "error": "text is required" }` |
| `author` missing, null, or empty string | `400` | `{ "error": "author is required" }` |
| Task ID does not exist | `404` | `{ "error": "Task not found" }` |
| Missing or invalid `x-api-key` | `401` | `{ "error": "Unauthorized" }` |

---

### GET /api/tasks/:id/comments

**Auth:** `x-api-key: taskflow-dev-key` required on all requests.

**Request**
```
GET /api/tasks/:id/comments
x-api-key: taskflow-dev-key
```

**Response — 200 OK (task with comments)**
```json
[
  {
    "id": "c-3f2a1b4c",
    "text": "Confirmed with Rachel — use the SSO endpoint.",
    "author": "u-001",
    "timestamp": "2025-02-10T14:23:00.000Z"
  },
  {
    "id": "c-7d4e2f1a",
    "text": "Updated. PR is up for review.",
    "author": "u-002",
    "timestamp": "2025-02-10T15:47:00.000Z"
  }
]
```

**Response — 200 OK (task with no comments)**
```json
[]
```

**Error responses**

| Condition | Status | Body |
|-----------|--------|------|
| Task ID does not exist | `404` | `{ "error": "Task not found" }` |
| Missing or invalid `x-api-key` | `401` | `{ "error": "Unauthorized" }` |

---

### Comment object schema

| Field | Type | Notes |
|-------|------|-------|
| `id` | string | Format: `c-` prefix + 8-char hex segment (matches existing `generateId` pattern) |
| `text` | string | Non-empty. Plain text only. Max length not enforced in this unit. |
| `author` | string | Non-empty user ID supplied by the caller in the request body (e.g. `"u-001"`). Not derived from the API key — see D2. |
| `timestamp` | string | ISO 8601 UTC, e.g. `"2025-02-10T14:23:00.000Z"` — set server-side. |

---

## Risk Assessment

| Capability | Complexity | Notes |
|------------|------------|-------|
| `POST /api/tasks/:id/comments` | Low | New route handler following existing patterns; input validation and ID generation are boilerplate |
| `GET /api/tasks/:id/comments` | Low | Read-only; follows existing GET-by-ID shape |
| Comment persistence (embedded array on task) | Low | `store.js` already reads/writes task objects; adding a `comments` field is a small change |
| Route registration order | Low | Mechanical — documented in CLAUDE.md; easy to get right, easy to verify |
| Comments panel (view) | Medium | Requires UI wiring to fetch and render comments on task-card click; depends on existing panel open/close behaviour |
| Add-comment input with optimistic update | Medium | Must handle submit, reset, error-preservation, and no-reload constraint — more UI state than a read-only panel |

---

## Scope Boundaries

The following are explicitly **out of scope** for this unit. Any PR touching these areas is out of bounds and should be deferred.

| Area | Deferred to |
|------|-------------|
| Stack trace suppression on existing endpoints (pre-comments) | Unit 2 — Error Safety |
| Input validation on existing task/user endpoints | Unit 3 — Validation & Security Hardening |
| Payload size limits, rate limiting, credential env-var migration | Unit 3 |
| Comment threading / `parentId` field | Unit 4 — Threaded Comments (v3) |
| @mention autocomplete and mention token storage | Unit 5 — @Mentions (v3) |
| Comment editing or deletion | Not scheduled |
| Rich-text, markdown, file attachments | Not scheduled |
| Comment pagination | Not scheduled |
| Notification delivery of any kind | Not scheduled |

---

## Decisions Made

**D1 — Storage: comments array embedded on the task object**  
Comments are stored as a `comments` array field directly on the task record in `tasks.json`. This keeps reads simple (one `store.getTaskById` call returns task + comments), avoids adding a new file, and is consistent with the flat-file persistence model. The open question in requirements.md (separate collection vs. embedded) is resolved here as embedded. Trade-off: if a task accumulates very many comments the task object grows — acceptable at current scale; a future unit can migrate to a separate collection without changing the API contract.

**D2 — Author field is supplied by the caller, stores user ID**  
`author` is provided in the `POST` request body as a user ID string (e.g. `"u-001"`), not derived from the API key. The current auth layer uses a single shared `x-api-key` — there is no per-request identity to derive from it. Storing a user ID (not a display name) matches how `assignee` works on the task model and avoids stale display names if a user is renamed. The UI resolves the display name by looking up the user. Tests that assert on `author` should supply a user ID in the request body and assert the same value is returned.

**D3 — Comment ID prefix: `c-`**  
Follows the existing `generateId(prefix)` convention in `src/utils/helpers.js`. Tasks use `t-`, users use `u-`, comments use `c-`.

**D4 — Route registration order**  
`POST /api/tasks/:id/comments` and `GET /api/tasks/:id/comments` must be registered **before** the generic `GET /:id` and `PUT /:id` routes in `src/routes/tasks.js`. This is required by the existing CLAUDE.md note on route ordering — Express will match `/:id` first and treat `"comments"` as a task ID otherwise.

**D5 — Timestamp set server-side**  
`timestamp` is set by the server at write time using the existing `timestamp()` helper. The request body must not include a `timestamp` field; if present it is ignored.

**D6 — Tests mock `store`, not the file system**  
Per CLAUDE.md and existing test patterns (see `src/__tests__/assign.test.js`): tests use `jest.mock('../data/store')` and import the app from `src/app.js`. No test reads or writes `tasks.json` directly.
