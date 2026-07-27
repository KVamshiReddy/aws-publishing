# Architecture Plan: task-comments

**Feature:** Task Comments (Unit 1)  
**Status:** Ready to implement — all concerns resolved  
**Spec:** docs/specs/task-comments.md

---

## Current Codebase Structure

### Entry points

| File | Role |
|------|------|
| `src/server.js` | Calls `app.listen`. Never imported by tests. |
| `src/app.js` | Configures Express, mounts middleware and routes, exports `app`. All tests import from here. |

### Request pipeline (in registration order)

```
CORS  →  JSON body parser  →  static files  →  logger  →  auth  →  task routes / user routes  →  404 fallback
```

Auth (`src/middleware/auth.js`) rejects any request without `x-api-key: taskflow-dev-key` except `GET /api/health`. It is a single shared key — there is no per-user session or identity on the request object.

### Route structure

`src/routes/tasks.js` registers handlers on an Express `Router`:

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/` | List all tasks; supports `?status=` and `?search=` filters |
| `GET` | `/:id` | Get task by ID |
| `POST` | `/` | Create task |
| `PUT` | `/:id` | Full update |
| `PUT` | `/:id/assign` | Assign a user — registered **before** `PUT /:id` so Express does not absorb `"assign"` as an ID |
| `DELETE` | `/:id` | Delete task |

**Critical ordering note:** The `/:id/assign` route must sit above `/:id` in the file. The same rule applies to the new `/:id/comments` routes.

### Data layer (`src/data/store.js`)

Pure synchronous flat-file persistence over two JSON files. Every call reads the file from disk, mutates the in-memory array, and writes the whole file back. No caching, no transactions.

Exposed functions: `getAllTasks`, `getTaskById`, `createTask`, `updateTask`, `deleteTask`, `getAllUsers`, `getUserById`, `createUser`.

### Current task schema (from `tasks.json`)

```json
{
  "id":          "t-001",
  "title":       "…",
  "description": "…",
  "status":      "todo | in-progress | done",
  "priority":    "low | medium | high",
  "assignee":    "u-001 | null",
  "tags":        ["…"],
  "createdAt":   "ISO 8601",
  "updatedAt":   "ISO 8601"
}
```

`comments` does not exist yet on any task record.

### ID generation (`src/utils/helpers.js`)

`generateId(prefix)` returns `<prefix>-<first-8-chars-of-uuid-v4>`. Tasks use `t-`, users `u-`. Comments will use `c-`.

`timestamp()` returns `new Date().toISOString()`.

### UI (`public/index.html`)

Single-page vanilla JS app. On load it fetches `/api/tasks` and `/api/users`, then renders a three-column kanban board. Each card has Edit and Delete buttons. There is no task detail view or comment UI today — both are new.

Card click is not wired up (cards have `cursor: default`). The modal system is already built and working: `openNewTaskModal` / `openEditModal` / `closeModal` toggle `.active` on `#modal`. The pattern for a second overlay/panel already exists in CSS (`.modal-overlay`).

### Test pattern (`src/__tests__/assign.test.js`)

- Import `app` from `src/app.js`
- `jest.mock('../data/store')` — all store functions become jest mocks; no file I/O in tests
- `beforeEach(() => jest.clearAllMocks())`
- `describe / it` blocks (not bare `test()`)
- Set `x-api-key` header on every request via supertest `.set('x-api-key', API_KEY)`
- Assert both HTTP status and response body shape

---

## Where the Feature Fits

### API layer (backend)

Two new sub-resource routes hang off the existing task router at `/:id/comments`. Both must be registered before `GET /:id` and `PUT /:id`. No new router file is needed — they belong in `src/routes/tasks.js` alongside the existing `/:id/assign` route.

### Data layer (backend)

Comments are stored as an array embedded on the task object (Decision D1, spec). `store.js` needs two new functions: one to append a comment to a task record, one to return the comments array. These are thin wrappers over the existing `getTaskById` / `updateTask` pattern and add no new files.

### UI layer (frontend)

A task detail panel (new) overlays when a card is clicked. It shows task metadata, the comments list, and the add-comment form. All interaction is via `fetch` to the new API endpoints.

---

## Storage Trade-offs

### Option A — Comments embedded on the task object (chosen)

Each task record in `tasks.json` grows a `comments: []` field.

```json
{
  "id": "t-001",
  "title": "…",
  "comments": [
    { "id": "c-3f2a1b4c", "text": "…", "author": "u-001", "timestamp": "…" }
  ]
}
```

**Pros:**
- `getTaskById` already returns the full task; one read gets task + comments with no extra call.
- `updateTask` already does a read-modify-write cycle; appending to `comments` is the same operation.
- Consistent with how `tags` (an array field) already works on tasks.
- Tests mock `getTaskById` and `updateTask` — no new mock surface.

**Cons:**
- Task objects grow over time. At current scale (single JSON file, small team) this is immaterial. A future unit can split to a separate file without changing the API contract.
- `GET /api/tasks` would include comment arrays in list responses if not explicitly stripped. Addressed by stripping `comments` before serialisation in the list and detail handlers (see Recommended Approach).

### Option B — Comments in a separate `comments.json` file

**Pros:** Task list responses stay lean; easier to grow comment volume independently.

**Cons:** Requires a new JSON file, new store functions, and a join on `taskId` in the route handler — meaningfully more code for no user-visible benefit at this scale. Two synchronous disk reads per comment operation instead of one. Inconsistent with how the existing data layer is organized.

**Decision:** Option A.

---

## Recommended Approach

### Backend

#### 1. Store functions (additions to `src/data/store.js`)

```js
// Does not delegate to updateTask() — updateTask always bumps updatedAt, which would be
// a misleading side-effect of posting a comment (a comment is not a task mutation).
function addComment(taskId, comment) {
  const tasks = getAllTasks();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx === -1) return null;
  const comments = tasks[idx].comments || [];
  tasks[idx] = { ...tasks[idx], comments: [...comments, comment] };
  writeJSON('tasks.json', tasks);
  return comment;
}

function getComments(taskId) {
  const task = getTaskById(taskId);
  if (!task) return null;       // null = task not found; [] = found but no comments
  const comments = task.comments || [];
  return comments.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}
```

`null` from `getComments` means "task does not exist" — the route handler turns it into a 404. The sort in `getComments` guards against manually reordered records in `tasks.json`; insertion order and timestamp order are always identical in normal operation.

#### 2. Route handlers (additions to `src/routes/tasks.js`)

Register both **before** `GET /:id`:

```js
router.post('/:id/comments', (req, res) => {
  const task = store.getTaskById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const { text, author } = req.body;
  if (!text)   return res.status(400).json({ error: 'text is required' });
  if (!author) return res.status(400).json({ error: 'author is required' });

  const user = store.getUserById(author);
  if (!user) return res.status(400).json({ error: 'User not found' });

  const comment = {
    id: generateId('c'),
    text,
    author,
    timestamp: timestamp(),
  };

  store.addComment(req.params.id, comment);
  res.status(201).json(comment);
});

router.get('/:id/comments', (req, res) => {
  const comments = store.getComments(req.params.id);
  if (comments === null) return res.status(404).json({ error: 'Task not found' });
  res.json(comments);
});
```

`author` is validated against `store.getUserById` for the same reason `PUT /:id/assign` validates `userId` — the stored value is used later to resolve a display name, and bad data is cheapest to catch at the boundary. Validation order is text first, author second (first-wins, matching every other handler in the file). Any `timestamp` field in the request body is ignored — `timestamp()` is always called server-side.

#### 3. `GET /api/tasks` and `GET /api/tasks/:id` — strip `comments`

Both list and detail handlers strip `comments` before responding. The spec does not require this — it only defines the `GET /:id/comments` sub-resource and is silent on what `GET /api/tasks` or `GET /api/tasks/:id` return. This is a defensive implementation choice: keeping the response shape identical to what callers receive today avoids breaking clients that don't expect a `comments` array, and makes the `GET /:id/comments` endpoint the single authoritative source for comment data. A future spec revision could explicitly allow comments in the task detail response without conflict.

```js
// GET /
router.get('/', (req, res) => {
  let tasks = store.getAllTasks().map(({ comments, ...rest }) => rest);
  // existing filter logic unchanged
  res.json(tasks);
});

// GET /:id
router.get('/:id', (req, res) => {
  const task = store.getTaskById(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { comments, ...rest } = task;
  res.json(rest);
});
```

#### 4. `PUT /api/tasks/:id` — explicitly strip `comments` from updates

The existing handler strips `id` and `createdAt` from the request body to prevent callers from overwriting read-only fields. `comments` should be stripped for the same reason — mutations to the comments array go through the dedicated POST endpoint, not a task update.

```js
const { id, createdAt, comments, ...changes } = req.body;
```

#### 5. Route registration order (final order in `tasks.js`)

```
POST  /                   (create task)
GET   /                   (list tasks)
POST  /:id/comments       ← new, before /:id
GET   /:id/comments       ← new, before /:id
PUT   /:id/assign
GET   /:id
PUT   /:id
DELETE /:id
```

### Frontend

#### Structure

No new JS files — all UI code lives in `public/index.html` following the existing pattern. The task detail panel is a second modal overlay using the existing `.modal-overlay` CSS class.

#### Card click

`renderCard` currently produces a `<div class="card">` with `cursor: default`. Add `onclick="openDetailPanel('${task.id}')"` to the card div and change the cursor to `pointer`. The Edit and Delete buttons call their own functions via `onclick`; add `event.stopPropagation()` to each so a button click does not also open the detail panel.

#### User identity

The app has no login. The `users` array is already fetched on init. The panel includes a user `<select>` populated from `users` — the selected value is sent as `author` when posting. This is the same pattern already used for the assignee selector in the task form.

#### Panel HTML (new, added alongside existing `#modal`)

```html
<div class="modal-overlay" id="detail-panel">
  <div class="modal" style="width:520px">
    <h2 id="detail-title"></h2>
    <div id="detail-meta"></div>

    <h3 style="margin:16px 0 8px">Comments</h3>
    <div id="comments-list"></div>

    <div class="form-group" style="margin-top:12px">
      <label for="comment-author">Posting as</label>
      <select id="comment-author"></select>
    </div>
    <div class="form-group">
      <label for="comment-input">Comment</label>
      <textarea id="comment-input" rows="3" placeholder="Add a comment…"></textarea>
    </div>
    <div id="comment-error" style="display:none;color:#c0392b;font-size:13px;margin-bottom:8px"></div>
    <div class="form-actions">
      <button class="btn btn-ghost" onclick="closeDetailPanel()">Close</button>
      <button class="btn btn-primary" id="comment-submit" onclick="submitComment()">Add Comment</button>
    </div>
  </div>
</div>
```

#### JS functions (new)

```
openDetailPanel(taskId)
  — stores taskId in a module-level variable
  — fetches GET /api/tasks/:id/comments
  — populates #comment-author select from the global users array
  — calls renderComments(), shows the overlay

closeDetailPanel()
  — removes .active, clears #comment-input, hides #comment-error

renderComments(comments)
  — if empty: sets #comments-list to '<div class="empty-state">No comments yet</div>'
  — otherwise: builds one div per comment showing author display name,
    formatted timestamp, and escaped text

submitComment()
  — reads text from #comment-input, author id from #comment-author
  — disables #comment-submit for the duration of the request
  — on success: calls renderComments with updated list, clears input, hides error
  — on failure: shows error in #comment-error, restores input text, re-enables button
```

Author display name in `renderComments` is resolved via the existing `getUserName(userId)` function already in `index.html`.

---

## Impact on Existing Endpoints and Data Model

### `tasks.json` — schema change

All existing task records lack a `comments` field. `getComments` uses `task.comments || []` — no migration needed.

### `GET /api/tasks` — no visible change

`comments` is stripped before serialisation. Existing callers see the same shape they receive today.

### `GET /api/tasks/:id` — no visible change

Same stripping applied. Callers use `GET /api/tasks/:id/comments` for comment data.

### `PUT /api/tasks/:id` — minor defensive change

`comments` is now explicitly stripped from the request body alongside `id` and `createdAt`. No behaviour change for existing callers (none send a `comments` key today).

### `PUT /api/tasks/:id/assign` — no change

Calls `store.updateTask` with `{ assignedTo: userId }` only.

### New endpoints summary

| Method | Path | Status on success | Error statuses |
|--------|------|-------------------|----------------|
| `POST` | `/api/tasks/:id/comments` | `201` + comment object | `400` (missing/invalid text, author, or user), `401` (no key), `404` (task not found) |
| `GET` | `/api/tasks/:id/comments` | `200` + array (may be `[]`) | `401` (no key), `404` (task not found) |

---

## Request/Response Shapes

### POST /api/tasks/:id/comments

**Request body:**
```json
{ "text": "Confirmed with Rachel — SSO endpoint.", "author": "u-001" }
```

**201 response:**
```json
{
  "id": "c-3f2a1b4c",
  "text": "Confirmed with Rachel — SSO endpoint.",
  "author": "u-001",
  "timestamp": "2025-02-10T14:23:00.000Z"
}
```

**Error responses:**
```json
{ "error": "text is required" }    // 400 — missing/empty text
{ "error": "author is required" }  // 400 — missing/empty author
{ "error": "User not found" }      // 400 — author not a valid user ID
{ "error": "Task not found" }      // 404
{ "error": "Unauthorized" }        // 401 (auth middleware)
```

### GET /api/tasks/:id/comments

**200 response (has comments):**
```json
[
  { "id": "c-3f2a1b4c", "text": "…", "author": "u-001", "timestamp": "…" },
  { "id": "c-7d4e2f1a", "text": "…", "author": "u-002", "timestamp": "…" }
]
```

**200 response (no comments):** `[]`

**Error responses:**
```json
{ "error": "Task not found" }  // 404
{ "error": "Unauthorized" }    // 401
```

### Comment object schema

| Field | Type | Set by | Notes |
|-------|------|--------|-------|
| `id` | string | Server | `generateId('c')` — format `c-xxxxxxxx` |
| `text` | string | Client (required) | Non-empty; plain text only |
| `author` | string | Client (required) | User ID, validated against `users.json` via `getUserById` |
| `timestamp` | string | Server | `timestamp()` — ISO 8601 UTC; any value sent in the body is ignored |
