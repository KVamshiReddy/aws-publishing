# Customer Feedback — TaskFlow v1 Beta

**Sources:** Zendesk tickets, Slack messages, email threads  
**Period:** December 2024 – January 2025  
**Customers:** Acme Corp, Bright Labs, Meridian Health

---

## Task Comments

**Type:** Feature request  
**Customers:** Acme Corp (blocker), Bright Labs (want), Meridian Health (want)

**Acme Corp — Rachel Torres, Eng Manager** [Source: Zendesk/Acme #4782, Slack/Acme]

Hard blocker for a $240K renewal with a stated decision date of **Feb 15**:

> "Our engineers discuss tasks in Slack then manually update descriptions — we're losing context constantly. Without comments, we can't replace our current tool."

Followed up unprompted on Jan 3 asking for a status update — this is actively on their radar.

**Bright Labs — Devon Park, CTO** [Source: Slack/BrightLabs]

Want, but explicitly deprioritized behind validation:

> "We'd love comments too, but fix validation first."

**Meridian Health — Dr. Lisa Huang, CTO** [Source: Email/Meridian]

Want, but framed as secondary to security cleanup. Specific use case: clinical team documenting patient-related notes on tasks. Expansion to 50 seats is contingent on security remediation, not comments directly.

---

## Input Validation

**Type:** Bug report + feature request (boundary between the two is blurry here)  
**Customers:** Bright Labs (blocker), Meridian Health (blocker), Acme Corp (mentioned)

**Bright Labs — Devon Park, CTO** [Source: Email/BrightLabs, Slack/BrightLabs]

This is a developer-experience crisis for Bright Labs — they are building their own UI on top of the TaskFlow API:

> "Invalid data returns `500: Cannot read properties of undefined`. We need proper 400 status codes and field-level errors."

Specific bug confirmed Jan 8: task created successfully with `title: null`, which then crashed their UI on render. This is not hypothetical — it is breaking their product today.

> "If every API call is a guessing game, we'll evaluate alternatives."

**Meridian Health — Compliance Team** [Source: Zendesk/Meridian #4823]

Compliance-grade finding from a formal security review:

> "Accepted 10MB payload" — no payload size limits at all

Hard deadline: **Feb 28 security review**. Not a preference — a gate.

---

## Error Handling (Stack Traces & Status Codes)

**Type:** Bug report + security issue  
**Customers:** Acme Corp (security concern), Bright Labs (blocker), Meridian Health (compliance finding)

**Acme Corp — Rachel Torres** [Source: Slack/Acme]

> "We sent a malformed request yesterday and got a 500 with a stack trace showing server paths. Not great."

Understated but pointed — "not great" from a 200-engineer org evaluating the product for a $240K contract is a significant signal.

**Meridian Health — Compliance Team** [Source: Zendesk/Meridian #4823]

Formally logged as a compliance finding: stack traces in error responses. Needs to be remediated before Feb 28.

**Bright Labs — Devon Park** [Source: Email/BrightLabs]

The `500: Cannot read properties of undefined` response is the specific error they're hitting on invalid input. Wants proper 4xx codes with field-level error messages.

---

## Rate Limiting

**Type:** Security/compliance requirement  
**Customers:** Meridian Health (blocker)

**Meridian Health — Compliance Team** [Source: Zendesk/Meridian #4823]

Formally flagged: no rate limiting present. One of four compliance findings that must be remediated before the **Feb 28 security review**. Blocking expansion to 50 clinical seats.

No other customer mentioned rate limiting.

---

## Hardcoded Credentials

**Type:** Security bug  
**Customers:** Meridian Health (compliance finding)

**Meridian Health — Compliance Team** [Source: Zendesk/Meridian #4823]

> "Possible hardcoded credentials in responses."

Flagged as a compliance finding. Wording is "possible" — may need investigation to confirm scope. Must be resolved before Feb 28.

No other customer mentioned this, but it's a systemic risk regardless.

---

## Core Product (Positive Signal)

**Meridian Health — Dr. Lisa Huang** [Source: Email/Meridian]

> "Core CRUD is exactly right for clinical staff."

Worth preserving — the underlying product is working. Security and validation issues are layered on top of a product that customers actually like.

---

## Urgency Summary

| Issue | Acme ($240K) | Bright Labs ($36K) | Meridian ($85K) | Hardest Deadline |
|-------|--------------|--------------------|-----------------|-----------------|
| Task comments | **BLOCKER** — Feb 15 renewal | Want (2nd priority) | Want (50-seat expansion) | Feb 15 |
| Input validation | Mentioned | **BLOCKER** — evaluating alternatives | **BLOCKER** — compliance | Feb 28 |
| Error handling / stack traces | Security concern | **BLOCKER** | Compliance finding | Feb 28 |
| Rate limiting | — | — | **BLOCKER** — compliance | Feb 28 |
| Hardcoded credentials | — | — | Compliance finding | Feb 28 |

## Open Questions

1. Meridian said "possible hardcoded credentials in responses" — is this confirmed? What are they seeing?
2. The 10MB payload acceptance — is there any server-side limit at all currently?
3. Acme's Feb 15 renewal decision: if comments slip past that date, is the contract lost, or is there a grace window?
4. Bright Labs said they'd "evaluate alternatives" — how serious is that threat given their $36K ARR?
