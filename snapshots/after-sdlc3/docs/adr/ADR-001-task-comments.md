# ADR-001: Task Comments — Storage, API, and Author Identity

**Date:** 2026-05-04  
**Status:** Accepted  
**Deciders:** Workshop Participant  
**Context doc:** docs/architecture/task-comments.md

---

## Context

Unit 1 adds text comments to tasks. Three decisions required resolution before implementation could begin:

1. Where to store comments (embedded on the task object vs. a separate collection)
2. How to identify the comment author given the absence of per-user authentication
3. Whether the task list and detail endpoints should expose embedded comment data

The codebase is a flat-file Express API (`tasks.json`, `users.json`) with synchronous read/write via `store.js`. There is no database, no session layer, and a single shared API key for all callers.

---

## Decision 1: Store comments as an embedded array on the task object

### What we decided

Each task record in `tasks.json` grows a `comments` field — an array of comment objects appended in place via a new `store.addComment` function.

```json
{
  "id": "t-001",
  "comments": [
    { "id": "c-3f2a1b4c", "text": "…", "author": "u-001", "timestamp": "…" }
  ]
}
```

### Alternatives considered

**Option B — Separate `comments.json` file with a `taskId` foreign key**

| | Option A (embedded) | Option B (separate file) |
|---|---|---|
| Reads to get task + comments | 1 | 2 |
| New store functions needed | 2 (`addComment`, `getComments`) | 4+ (`readComments`, `writeComments`, query by taskId) |
| New data files | 0 | 1 |
| Consistency with existing model | High (`tags` is also an array on the task) | Low |
| Mock surface in tests | Unchanged | Larger |
| Risk if comments grow large | Task object grows; mitigable later | None |

### Why we chose Option A

The codebase organises everything on the record it belongs to — `tags`, `assignee`, and `createdAt` are all fields on the task, not in separate files. A separate comments file would be the only join in the entire data layer, adding complexity with no benefit at current scale.

`store.updateTask` already does a read-modify-write cycle. Appending a comment is structurally identical: find the record, mutate one field, write back. No new I/O pattern is introduced.

If comment volume ever makes the embedded approach impractical, the migration to a separate collection does not require changing the API contract — the endpoints remain the same.

### Consequences

- `tasks.json` records grow over time as comments accumulate. Acceptable at current scale.
- `GET /api/tasks` and `GET /api/tasks/:id` must strip the `comments` field before responding, to prevent comment arrays leaking into task list/detail responses (see Decision 3).
- No new JSON file needs to be seeded or maintained.

---

## Decision 2: `author` is supplied by the caller and validated against `users.json`

### What we decided

The `POST /api/tasks/:id/comments` request body must include an `author` field containing a valid user ID (e.g. `"u-001"`). The handler validates it via `store.getUserById` before storing the comment. An invalid or missing author returns `400`.

### Why we can't derive author from the request

The auth middleware uses a single shared API key (`x-api-key: taskflow-dev-key`). Every caller presents the same key — the server cannot infer which user is making the request. This is a known limitation of the current auth design, deferred to a future unit.

### Alternatives considered

**Accept any non-empty string as `author`** — Simpler handler, no extra store read. But the stored value is used later to resolve a display name in the UI. Storing an unvalidated string means the UI silently fails to render an author name for any comment posted with a bad ID. The error is cheap to catch at the boundary.

**Derive from the API key** — Not possible with the current single-key model.

**Hardcode a default user server-side** — Hides the problem; every comment would show the same author. Not acceptable.

### Why we chose caller-supplied + validated

`PUT /api/tasks/:id/assign` already follows exactly this pattern: the caller supplies a `userId`, the handler calls `store.getUserById`, and returns `400` if not found. Applying the same pattern to `author` keeps the API consistent and catches integrity errors at write time rather than at read time.

### Consequences

- `POST /api/tasks/:id/comments` makes one extra store read per request (task lookup + user lookup). Both are synchronous reads of the same in-memory-ish file; negligible overhead.
- The UI must present a way for the caller to identify themselves. Resolved by a "Posting as" user selector in the comment panel, populated from the `users` array already fetched on page load.
- When per-user auth is added in a future unit, the `author` field can be derived server-side and the request body field removed — the stored shape does not need to change.

---

## Decision 3: Strip `comments` from task list and detail responses

### What we decided

`GET /api/tasks` and `GET /api/tasks/:id` both strip the `comments` field before serialising the response. Callers who want comments use `GET /api/tasks/:id/comments`.

### Alternatives considered

**Return `comments` embedded in task responses** — No additional code, but every list response would include comment arrays for tasks that have them. Callers who don't need comments receive more data than expected. Callers doing strict schema validation could break.

### Why we chose stripping

The purpose of the list and detail endpoints is to describe the task itself. Comments are a sub-resource with their own dedicated endpoint. Mixing them into the task response conflates two different concerns and grows the payload without a use case. The stripping is a single destructuring line per handler, and it keeps the task response shape identical to what callers receive today.

### Consequences

- `GET /api/tasks` and `GET /api/tasks/:id` response shapes are unchanged from their pre-comments behaviour. Existing callers see no difference.
- `PUT /api/tasks/:id` must also strip `comments` from the incoming request body (alongside the existing `id` and `createdAt` strips) so callers cannot overwrite the comments array through the task update endpoint.
- `GET /api/tasks/:id/comments` is the single authoritative source for comment data.
