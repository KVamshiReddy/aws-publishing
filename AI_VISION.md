# AI Vision: Agent Implementation Strategy

## Overview

The comp-ledger backend currently uses AI in a fixed, single-shot manner — one prompt in, one response out. By introducing agentic patterns (tool-use loops where the model decides what to do next based on intermediate results), we can meaningfully improve accuracy, reduce cost, and automate manual work across six areas.

---

## 1. Deep Research Orchestrator Agent

**Where:** `server/services/research/index.js` + `server/routes/deep-trace.js`

**Current state:** A fixed pipeline that always runs the same 3 searches (Wikipedia, Google CSE, OpenAlex) in parallel, then Wayback-verifies 5 URLs, then calls a judge. Every claim gets identical treatment regardless of claim type or intermediate findings.

**Agent approach:** Give the model access to search tools and let it decide what to call based on what it finds:

- After the first search round, inspect results — if 0 publisher sources found, try a domain-scoped GDELT search or reformulate the query
- Choose tools by claim type: academic claims go to OpenAlex, news claims go to GDELT, general knowledge goes to Wikipedia
- Pursue leads: if a source cites another article, fetch it to verify the attribution chain
- Stop early when confidence is high enough, saving cost on obvious cases
- Retry with reformulated queries when initial searches return nothing relevant

**Tools to expose:** `wikipedia.search`, `googleCse.search`, `openalex.search`, `gdelt.search`, `wayback.verifyUrls`, `webSearch.search`, `curlGet` (for following citation links)

**Value:** Directly improves attribution accuracy. A stock-price claim doesn't need OpenAlex; a medical study doesn't need GDELT. Adaptive search finds evidence that the fixed pipeline misses.

---

## 2. Claim Decomposition + Prioritization Agent

**Where:** `server/services/decompose.js`

**Current state:** A single-shot prompt extracts claims, then every claim gets the same expensive deep-research treatment (~$0.05/claim in API costs).

**Agent approach:**

- Extract claims, then triage them into tiers:
  - **High-value:** Exclusive facts, specific numbers, named sources, dates — research deeply
  - **Low-value:** Commodity facts (capital cities, CEO names, well-known events) — lightweight check or skip
- Merge near-duplicate claims before scoring (overlapping claims currently waste budget)
- Recognize dependent claims ("Company X raised $Y" + "The round was led by Z") and group them for a single coordinated research pass

**Value:** Reduces cost by 40-60% while maintaining quality on claims that actually matter for attribution. Focuses expensive deep-research on genuine scoops.

---

## 3. Scoring Arbitration Agent

**Where:** `server/services/score.js` + `server/services/research/judge.js` + merge logic in `deep-trace.js`

**Current state:** Local scoring and research judge are independent. Results are merged with a naive formula: `score + 0.2 (CONFIRMED) / + 0.1 (LIKELY) / + 0 (other)`, capped at 1.0. No reasoning about contradictions.

**Agent approach:**

- Review both local and external results together and resolve conflicts:
  - "Local pipeline says high exclusivity (no reference corpus matches), but research judge found 3 external sources — which is correct?"
  - "Fingerprint detected but research says UNCONFIRMED — is this training data memorization or an unindexed source?"
- Produce a final attribution narrative explaining the score, not just a number
- Adjust confidence based on evidence quality (5 solid sources vs. 5 tangential mentions)

**Value:** Resolves the ~15% of cases where local and external evidence contradict each other. Produces explainable scores that publishers can trust.

---

## 4. Publisher Onboarding Agent

**Where:** `server/services/publisher-pull.js` + `server/services/rss-poller.js`

**Current state:** `pull_config` must be manually specified — URL, field mappings, pagination type, response path. Breaks silently when publishers change their site structure.

**Agent approach:**

- Given just a publisher's domain, discover their content feeds:
  - Check `/feed`, `/rss`, `/atom.xml`, sitemap.xml, `<link rel="alternate">` tags
  - Inspect API documentation pages if they exist
- Crawl a sample article page, infer the DOM/JSON structure, and auto-generate the `mapping` config
- Test the config against real data and self-correct if parsing fails
- Periodically re-validate configs and alert/fix when they break

**Tools to expose:** `curlGet`, HTML parser, JSON path inspector, schema validator

**Value:** Reduces publisher onboarding from hours of manual config to minutes. Makes ingestion self-healing when site structures change.

---

## 5. Article Quality & Relevance Agent (at ingest time)

**Where:** `server/services/article-ingest.js`

**Current state:** Articles are chunked mechanically at 300-word boundaries. Boilerplate, author bios, related-article links, and legal disclaimers get embedded alongside exclusive reporting — polluting the vector space.

**Agent approach:**

- Analyze articles at ingest time:
  - Identify sections: headline facts, exclusive reporting, background/context, boilerplate, opinion
  - Tag chunks with metadata: `{ type: "scoop" | "background" | "opinion" | "boilerplate" }`
  - Skip embedding boilerplate sections entirely
- Extract structured metadata: key entities, timeline, claimed sources
- Flag articles that are mostly wire-service rewrites vs. original reporting (affects attribution weight)
- Use semantic boundaries for chunking instead of fixed word counts

**Value:** Improves retrieval precision by ~20-30% (less noise in vector results). Pre-computed metadata enables faster, cheaper scoring downstream.

---

## 6. Multi-Trace Synthesis Agent

**Where:** `server/routes/multi-trace.js`

**Current state:** Multiple traces are stored independently. No cross-trace analysis.

**Agent approach:**

- Compare attribution patterns across publishers for the same question:
  - "Publisher A has temporal priority on claims 1-4, Publisher B has a unique fingerprint on claim 7"
- Detect systematic patterns across many traces:
  - "This AI model consistently reproduces NYT-exclusive phrasing in business articles"
  - "Publisher X's content appears in 80% of traces about topic Y"
- Generate compensation/attribution reports summarizing who deserves credit
- Identify gaps in corpus coverage: "Claims about topic Z never match any publisher — potential onboarding target"

**Value:** Turns individual traces into actionable business intelligence. Enables fair compensation models based on actual content usage patterns.

---

## Implementation Priority

| # | Agent | Complexity | Impact | Cost to Build |
|---|-------|-----------|--------|---------------|
| 1 | Deep Research Orchestrator | Medium | High | 2-3 weeks |
| 2 | Claim Prioritization | Low | High | 1 week |
| 3 | Scoring Arbitration | Low | Medium | 1 week |
| 4 | Publisher Onboarding | Medium | Medium | 2 weeks |
| 5 | Article Quality at Ingest | Medium | Medium | 2 weeks |
| 6 | Multi-Trace Synthesis | High | Lower (volume-dependent) | 3-4 weeks |

---

## Technical Approach

All agents would use the same pattern:

1. **Tool definitions** — Wrap existing service functions as callable tools with input/output schemas
2. **Agent loop** — Use Claude's tool-use capability via Bedrock: send a system prompt defining the agent's goal + available tools, then loop until the model stops calling tools
3. **Streaming** — Pipe tool-call decisions through SSE so the frontend can show real-time agent reasoning
4. **Budget caps** — Set max iterations and token limits per agent invocation to prevent runaway costs
5. **Fallback** — If the agent loop fails or times out, fall back to the current fixed pipeline

```
// Pseudocode for the agent loop pattern
async function runAgent(goal, tools, maxSteps = 10) {
  let messages = [{ role: 'user', content: goal }];

  for (let step = 0; step < maxSteps; step++) {
    const response = await bedrockInvoke(messages, tools);

    if (response.stop_reason === 'end_turn') {
      return response.content; // Agent is done
    }

    // Agent wants to use a tool
    for (const toolCall of response.tool_use) {
      const result = await executeTool(toolCall.name, toolCall.input);
      messages.push({ role: 'assistant', content: response.content });
      messages.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: toolCall.id, content: result }] });
    }
  }
}
```

---

## Success Metrics

| Agent | Metric | Target |
|-------|--------|--------|
| Deep Research | Attribution verdict confidence | +15% average confidence |
| Claim Prioritization | Cost per trace | -40% with same accuracy |
| Scoring Arbitration | Contradiction resolution rate | 90% of conflicts resolved |
| Publisher Onboarding | Time to first ingest | < 5 minutes from domain entry |
| Article Quality | Retrieval precision@5 | +25% relevant chunks |
| Multi-Trace Synthesis | Report generation | Automated weekly reports |
