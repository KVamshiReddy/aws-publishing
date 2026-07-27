# Implementation Plan: task-comments

Spec: `docs/specs/task-comments.md`  
Architecture: `docs/architecture/task-comments.md`  
Tests: `src/__tests__/comments.test.js`

Steps are ordered so each one compiles and passes its own tests before the
next begins. Backend first (testable in isolation), then frontend.

---

## Step 1 — Store: add `addComment` and `getComments` to `src/data/store.js`

- [x] Add `addComment(taskId, comment)`:
  - Reads full task list via `getAllTasks()`
  - Finds index of `taskId`; returns `null` if not found
  - Appends `comment` to `task.comments` (defaulting to `[]` if absent)
  - Writes the mutated array back with `writeJSON`
  - Returns the comment object
  - Does **not** call `updateTask` — must not bump `updatedAt` (see arch note)
- [x] Add `getComments(taskId)`:
  - Calls `getTaskById(taskId)`; returns `null` if not found (route maps null → 404)
  - Returns `task.comments || []`
  - Sorts by `timestamp` ascending (`.localeCompare`) to guard against hand-edited JSON
- [x] Export both functions in `module.exports`

> Tests unlocked: all `store.addComment.mockImplementation` and
> `store.getComments.mockReturnValue` calls in `comments.test.js` will
> stop throwing "Cannot read properties of undefined".

---

## Step 2 — Routes: add `POST` and `GET /:id/comments` to `src/routes/tasks.js`

Register both routes **before** `GET /:id` (Express route-order rule from CLAUDE.md).

- [x] `POST /:id/comments`:
  - Looks up task; 404 if not found
  - Validates `text`: missing / null / empty string → 400 `{ error: 'text is required' }`
  - Validates `author`: missing / null / empty string → 400 `{ error: 'author is required' }`
  - Validates `author` against `store.getUserById`; unknown ID → 400 `{ error: 'User not found' }`
  - Builds comment: `{ id: generateId('c'), text, author, timestamp: timestamp() }`
  - Ignores any `timestamp` in request body (server always sets it)
  - Calls `store.addComment(taskId, comment)`
  - Returns 201 with the comment object
- [x] `GET /:id/comments`:
  - Calls `store.getComments(req.params.id)`
  - `null` return → 404 `{ error: 'Task not found' }`
  - Otherwise returns 200 with the array (may be `[]`)
- [x] Confirm route registration order in the file matches the arch plan:
  ```
  POST  /
  GET   /
  POST  /:id/comments   ← new
  GET   /:id/comments   ← new
  PUT   /:id/assign
  GET   /:id
  PUT   /:id
  DELETE /:id
  ```

> Tests unlocked: all API-level tests (AC-1 through AC-7, AC-8 through AC-10,
> and the auth 401 cases) should now pass with `npm test`.

---

## Step 3 — Defensive updates to existing route handlers in `src/routes/tasks.js`

- [x] `GET /` — strip `comments` before serialising:
  ```js
  let tasks = store.getAllTasks().map(({ comments, ...rest }) => rest);
  ```
- [x] `GET /:id` — strip `comments` before serialising:
  ```js
  const { comments, ...rest } = task;
  res.json(rest);
  ```
- [x] `PUT /:id` — add `comments` to the list of stripped read-only fields:
  ```js
  const { id, createdAt, comments, ...changes } = req.body;
  ```

> These are defensive implementation choices (see arch doc). No new tests
> needed — existing tests for these endpoints do not send or assert on
> `comments` so they continue to pass.

---

## Step 4 — UI: CSS additions to `public/index.html`

- [x] Add `.detail-panel` style for the wider modal (520 px, scrollable comments list):
  ```css
  .detail-panel { width: 520px; max-height: 80vh; overflow-y: auto; }
  ```
- [x] Add `.comment-item` style for individual rendered comments
  (author name bold, timestamp muted small text, comment text body)
- [x] Change `.card` `cursor: default` → `cursor: pointer` (card click now opens panel)

---

## Step 5 — UI: detail panel HTML in `public/index.html`

Add the following alongside the existing `#modal` overlay:

- [x] Outer `<div class="modal-overlay" id="detail-panel">`
- [x] Inner `<div class="modal detail-panel">` containing:
  - `<h2 id="detail-title">` — task title
  - `<div id="detail-meta">` — status / priority / assignee line
  - `<h3>Comments</h3>` section header (satisfies AC-11)
  - `<div id="comments-list">` — populated by `renderComments()`
  - "Posting as" `<select id="comment-author">` populated from `users`
  - `<textarea id="comment-input" rows="3">` (satisfies AC-15)
  - `<div id="comment-error" style="display:none">` — error display (AC-18)
  - Close button (`onclick="closeDetailPanel()"`) + "Add Comment" submit
    button with visible text label (satisfies AC-15)

---

## Step 6 — UI: JavaScript in `public/index.html`

- [x] Module-level variable `let currentTaskId = null` to track the open task

- [x] `openDetailPanel(taskId)`:
  - Sets `currentTaskId = taskId`
  - Fetches `GET /api/tasks/:id` for title/meta; fetches `GET /api/tasks/:id/comments` for comments list
  - Populates `#detail-title` and `#detail-meta`
  - Populates `#comment-author` select from global `users` array
  - Calls `renderComments(comments)`
  - Adds `.active` to `#detail-panel` overlay
  - Satisfies AC-11

- [x] `closeDetailPanel()`:
  - Removes `.active` from `#detail-panel`
  - Clears `#comment-input`, hides `#comment-error`
  - Resets `currentTaskId = null`

- [x] `renderComments(comments)`:
  - Empty array → sets `#comments-list` to `<div class="empty-state">No comments yet</div>` (AC-12)
  - Otherwise renders one `.comment-item` per comment showing:
    - Author display name via `getUserName(comment.author)` (AC-13)
    - Timestamp (AC-13)
    - Escaped comment text via `esc()` (AC-13)
  - Oldest first = array index 0 first; relies on server returning oldest-first order (AC-13)

- [x] `submitComment()`:
  - Reads `text` from `#comment-input`
  - If empty: early return without sending a network request (see decision below)
  - Reads `author` from `#comment-author`
  - Disables `#comment-submit` for duration of request
  - `POST /api/tasks/:id/comments` with `{ text, author }`
  - On success (2xx):
    - Appends the returned comment to the displayed list via `renderComments` (AC-14, no reload)
    - Clears `#comment-input` (AC-17)
    - Hides `#comment-error`
  - On non-2xx:
    - Shows error message in `#comment-error` (AC-18)
    - Restores `#comment-input` text (AC-18)
  - Re-enables `#comment-submit`

- [x] Update `renderCard(task)`:
  - Add `onclick="openDetailPanel('${task.id}')"` to the outer `.card` div (AC-11)
  - Add `event.stopPropagation()` to existing Edit and Delete button `onclick` handlers
    so a button click does not also open the detail panel

- [x] Wire overlay-click-to-close on `#detail-panel` (consistent with existing `#modal` behaviour):
  ```js
  document.getElementById('detail-panel').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeDetailPanel();
  });
  ```

---

## Step 7 — Verify

- [x] Run `npm test` — all tests in `comments.test.js` pass; no regressions in `assign.test.js`
- [x] Start dev server (`npm run dev`) and manually verify UI acceptance criteria:
  - AC-11: clicking a card opens the detail panel with a "Comments" heading
  - AC-12: task with no comments shows "No comments yet"
  - AC-13: task with comments shows author name, timestamp, text; oldest first
  - AC-14: submitting a comment appends it to the list without page reload
  - AC-15: panel contains a textarea and a labelled submit button
  - AC-16: empty textarea prevents or skips the network request
  - AC-17: after submit the textarea is cleared
  - AC-18: a failed POST shows an error message and preserves the textarea text

---

## Decisions

**AC-16: silent skip (early return) for empty submit**

Using option (b): guard at the top of `submitComment()` with an early return
when `text.trim()` is empty. Reasoning: the spec explicitly permits this path,
the `<textarea>` is already a clear affordance for the user, and adding a
disabled-button state would require an extra `input` event listener with no
spec requirement driving it. The project guidance says not to add features
beyond what the task requires. Silent skip is the minimal-correct choice.

---

**`#detail-meta` content: title + status + priority + assignee**

Showing title, status, priority, and assignee in the panel header. Reasoning:
AC-13 requires the panel to render comments with enough context to be useful,
and the task identity fields (status, priority, assignee) are already fetched
via `GET /api/tasks/:id` to populate the title anyway — no extra network
request. Omitting them would require the user to close the panel just to recall
what task they are commenting on. This mirrors the card exactly, which is the
natural mental model. The spec is silent here, but the architecture plan
explicitly lists `#detail-meta` for this purpose.
