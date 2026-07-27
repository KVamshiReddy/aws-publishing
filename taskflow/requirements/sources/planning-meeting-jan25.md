# Planning Meeting — January 25, 2025
## TaskFlow v2 — What ships first?

**Zoom auto-transcript | 25 min | 4 participants**

---

**Sarah Chen (Product Lead):** Let's keep this short. We have three sprints before the Acme renewal in March. What ships first?

**Priya Patel (Customer Success):** Comments. Full stop. Every enterprise customer is asking for it. Acme's Rachel Torres said it directly in the QBR — "no comments, no renewal." That's $240K ARR. Bright Labs wants it too. Meridian's clinical team needs it for patient task notes.

**Marcus Rivera (Engineering Lead):** I agree comments is the priority. The question is scope. Are we talking simple text comments on tasks, or threaded discussions with @mentions and notifications?

**Priya Patel:** Start simple — text comments on tasks. Each comment has an author and timestamp. Customers can see who said what and when. That's enough to unblock the Acme renewal. We can add @mentions and threading later.

**James Okonkwo (Senior Dev):** Technically it's clean. New comments array on each task, or a separate comments collection keyed by task ID. New API endpoints — POST and GET comments for a task. A comments panel in the UI below the task detail. Maybe two days of work.

**Sarah Chen:** What about the validation and error handling asks from Bright Labs?

**Marcus Rivera:** Still important but not the renewal blocker. Devon from Bright Labs said himself — "we'd love comments too, but fix validation first." I'd flip that. Ship comments first because it's the revenue driver, then do validation as unit 2. The validation work is mostly middleware — it doesn't block comments.

**James Okonkwo:** Agree. Comments is a new feature, validation is hardening. New features drive renewals, hardening doesn't. Plus the comments work gives us a chance to set up proper input validation on the NEW endpoints from day one, rather than retrofitting old ones.

**Priya Patel:** Love that. I can tell Acme: "comments shipping this sprint, validation improvements right after."

**Sarah Chen:** OK I'm hearing consensus. Let me capture:

1. **Unit 1: Task Comments** — API + UI. Simple text comments with author and timestamp. Visible in the kanban board when you click a task. This is the MUST.
2. **Unit 2: Input validation + error format** — Proper status codes, field validation, consistent error responses. SHOULD — ships right after comments.
3. **Unit 3: Auth hardening + rate limiting** — Move creds to env vars, add rate limits. COULD for this cycle.
4. **Deferred: Search/filter, @mentions, threading** — v3.

**Marcus Rivera:** One request — whatever we build, tests from day one. TDD. No more shipping without tests.

**James Okonkwo:** Seconded. And let's write the spec BEFORE we code this time. The last feature was designed mid-PR and it showed.

**Sarah Chen:** Deal. Spec first, tests first, then build. Comments is sprint 1. Let's go.

---

*[Meeting ended. Action: write spec for task comments feature before implementation begins.]*
