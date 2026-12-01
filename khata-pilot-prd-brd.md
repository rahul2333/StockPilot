# KhataPilot — Product Requirements Document / Business Requirements Document

**Status:** Draft for build scope  
**Version:** 0.1  
**Date:** 2026-12-01  
**Product owner:** ShopLedger project  
**Working name:** KhataPilot: Self-Improving Retail Policy Lab

## 1. Executive summary

KhataPilot is a safe, explainable decision laboratory for small retailers. It uses ShopLedger sales, inventory, pricing, and customer-credit data to generate competing inventory policies, replay them against historical or synthetic shop activity, score their outcomes, and recommend a policy that performs well on unseen data.

The product is not an autonomous purchasing bot and does not directly change live orders. Its central promise is evidence-backed improvement:

> “This policy reduced stockouts and excess cash exposure in simulation, passed regression tests, and still performed well on unseen weeks. Approve it?”

The project demonstrates the ideas of autoresearch, evolutionary search, and evaluation-driven agents in a practical Indian small-retail setting.

## 2. Business problem

Small shops commonly make replenishment and promotion decisions using fixed rules, intuition, or spreadsheets. Those decisions are difficult because:

- demand changes by weekday, season, festival, and promotion;
- supplier lead times are uncertain;
- over-ordering ties up scarce cash;
- under-ordering causes stockouts and lost sales;
- customer credit creates additional cash-flow risk;
- shop owners need explanations, not opaque model outputs.

Existing inventory assistants generally forecast demand or produce reorder recommendations. KhataPilot differentiates by searching for and comparing complete decision policies, preserving alternative strategies, and proving whether the selected policy generalizes beyond the data used to discover it.

## 3. Product vision

Give a small retailer a transparent AI operations researcher that can safely test thousands of “what if” decisions, learn which policies work, and present the evidence needed for a human to approve a change.

## 4. Goals and success measures

### 4.1 Product goals

1. Provide a working end-to-end policy optimization workflow on top of ShopLedger.
2. Make every candidate policy reproducible, comparable, and explainable.
3. Improve a measurable retail objective against a clearly defined baseline.
4. Protect against overfitting through validation and holdout replay.
5. Keep all actions human-approved and reversible.
6. Produce a public, runnable demo using synthetic or sanitized data.

### 4.2 Competition success measures

The demo should visibly prove:

- at least three candidate policies are generated;
- each candidate is evaluated against the same dataset and constraints;
- a solution tree records parents, branches, scores, and reasons;
- the selected policy beats the baseline on at least one primary metric;
- the selected policy does not materially regress on safety metrics;
- the selected policy performs acceptably on holdout data;
- the full result can be reproduced from a clean checkout.

### 4.3 Initial target metrics

These are demo targets, not guaranteed business outcomes:

- 10% or greater simulated profit improvement versus baseline;
- 20% or greater reduction in stockout events;
- 10% or greater reduction in excess inventory value;
- no increase in credit-risk breaches;
- holdout score within 10% of validation score.

## 5. Users and personas

### Primary user: shop owner or manager

Needs quick recommendations, understands products and customers better than any model, and must retain final control over purchasing and pricing decisions.

### Secondary user: developer or analyst

Needs to inspect policy definitions, evaluation runs, branches, metrics, test cases, and generated evidence.

### Reviewer or judge

Needs a short, convincing demonstration that the system is useful, technically credible, safe, and reproducible.

## 6. Product scope

### 6.1 Must have for MVP

- Synthetic shop-data generator with products, sales, stock, suppliers, lead times, prices, coupons, and customer-credit events.
- Historical replay simulator with configurable demand, lead-time, cash, and stockout assumptions.
- Baseline reorder policy.
- Policy representation that is constrained and inspectable; no arbitrary production-code execution.
- Candidate policy generation through Codex-assisted prompts or a local deterministic generator.
- Deterministic evaluator with profit, stockout, excess inventory, waste, cash exposure, and credit-risk metrics.
- Validation and holdout dataset split.
- Policy archive and solution-tree metadata.
- Dashboard showing runs, branches, rankings, metric breakdowns, and explanations.
- Human approval state and rollback to the baseline policy.
- Focused automated tests for simulator invariants and policy evaluation.
- Public setup instructions and a repeatable demo command.

### 6.2 Should have

- Promotion and coupon policies in addition to reorder policies.
- Supplier reliability and lead-time uncertainty.
- Scenario comparison for normal weeks, festival spikes, supplier delays, and cash shortages.
- Exportable evidence report in Markdown or JSON.
- Scheduled evaluation run using a sanitized fixture.
- Optional MCP-compatible interface for querying results.

### 6.3 Could have later

- Voice or WhatsApp-style shop-owner interface.
- Multi-store comparison.
- GST-aware margin and tax reporting.
- Learned demand forecasting model.
- Real purchase-order draft generation requiring explicit approval.
- Plugin-style policy families.

### 6.4 Explicitly out of scope for MVP

- Automatic purchase-order submission.
- Real customer or production data.
- Handling payment credentials, bank accounts, or supplier credentials.
- Unrestricted self-modification of the application or server.
- Claims of guaranteed profit improvement.
- Fully autonomous pricing or credit decisions.

## 7. Core user journeys

### Journey A: Run a policy experiment

1. User selects a demo dataset and objective profile.
2. System displays the baseline policy and baseline metrics.
3. User starts an experiment.
4. The agent proposes one or more candidate policies.
5. Each policy is validated in an isolated replay environment.
6. The system records the candidate, parent, parameters, score, failures, and explanation.
7. The system branches from promising candidates and continues until the run budget is reached.
8. The dashboard ranks candidates and displays the solution tree.

### Journey B: Verify generalization

1. User selects the current best candidate.
2. System runs it against an unseen holdout period.
3. System compares baseline, validation, and holdout metrics.
4. System marks the result as `promote`, `review`, or `reject` based on thresholds.

### Journey C: Approve or roll back

1. User reviews the winning policy and metric breakdown.
2. User approves it for the demo environment.
3. System records who approved it and the policy version.
4. User can roll back to the baseline or a previous approved policy.

## 8. Functional requirements

### FR-1: Data and fixtures

- The system shall provide a deterministic synthetic dataset seed.
- The dataset shall include products, categories, cost, selling price, stock, sales, suppliers, lead time, and customer-credit events.
- The system shall support normal, seasonal, promotion, supplier-delay, and cash-constrained scenarios.
- The system shall make it clear that demo data is synthetic.

### FR-2: Policy model

- A policy shall be represented as structured JSON or a restricted policy module.
- A policy shall define inputs, decision rules, constraints, and objective metadata.
- A policy shall be versioned and linked to its parent candidate.
- A policy shall declare its maximum order quantity, cash limit, and safety constraints.

### FR-3: Simulation

- The simulator shall replay events in chronological order.
- It shall model stock receipts, sales, stockouts, expiry or waste where configured, cash, and credit exposure.
- It shall produce the same result for the same seed, policy, and dataset.
- It shall never mutate the checked-in production database during tests or experiments.

### FR-4: Evaluation

- Each candidate shall receive a score and a metric vector.
- The evaluator shall calculate at least profit, stockout rate, excess inventory value, cash exposure, waste, and credit-risk breaches.
- Evaluation shall include validation and holdout datasets.
- The evaluator shall reject malformed policies and safety-limit violations.
- The evaluator shall preserve raw run results for inspection.

### FR-5: Search and archive

- The system shall support multiple candidate branches.
- The archive shall retain the best candidate and selected non-dominated or novel candidates.
- Search selection shall not be limited to the single highest-scoring parent.
- Each candidate shall record its parent, change summary, score, and evaluation status.

### FR-6: Explanations

- The system shall explain why a candidate changed from its parent.
- It shall show which metrics improved or regressed.
- It shall show representative events where the candidate avoided a stockout, reduced excess stock, or violated a constraint.
- Explanations shall be derived from recorded simulation facts, not invented claims.

### FR-7: Approval and rollback

- The system shall require explicit human approval before activating a candidate in the demo environment.
- Activation shall create an auditable record.
- The system shall support rollback to any previous approved policy.

### FR-8: Evidence and reproducibility

- The system shall export a run summary containing seed, dataset version, policy versions, metrics, test status, and timestamps.
- A clean checkout shall be able to regenerate the demo results within documented tolerances.

## 9. Non-functional requirements

### Safety

- Use synthetic or sanitized data only.
- Run candidate policies in an isolated workspace or process.
- Enforce order, cash, and credit limits outside the generated policy.
- Treat model-generated code and text as untrusted input.
- Do not expose credentials or production records.

### Reliability

- A failed candidate must not stop the complete experiment.
- A failed evaluation must be recorded distinctly from a low-scoring result.
- The baseline must remain available even when all candidate policies fail.

### Explainability

- Every displayed score must have a metric definition.
- Every promotion recommendation must show validation and holdout evidence.

### Performance

- A demo run of 10–20 candidates should finish within a practical local development session.
- The system should support a smaller quick mode for judges.

### Maintainability

- Keep HTTP parsing and responses in `routes/`.
- Keep reusable simulation, policy, scoring, and persistence logic in `lib/`.
- Match the repository’s existing CommonJS JavaScript style.

## 10. Proposed architecture

```text
ShopLedger data / synthetic fixtures
              |
              v
      Dataset and scenario builder
              |
              v
        Replay simulator
              |
              v
 Candidate policy runner <---- Policy generator / Codex workflow
              |
              v
        Evaluation harness
              |
      +-------+--------+
      |                |
      v                v
 Policy archive    Dashboard/API
 solution tree     explanations
      |
      v
 Approval + rollback
```

### Suggested modules

- `lib/simulator.js` — deterministic event replay.
- `lib/policy.js` — policy schema, validation, and safe execution.
- `lib/scenarios.js` — synthetic data and scenario generation.
- `lib/evaluator.js` — metrics, constraints, and scoring.
- `lib/search.js` — branching, archive retention, and candidate selection.
- `lib/experiment-store.js` — run, candidate, metric, and approval persistence.
- `routes/experiments.js` — experiment API endpoints.
- `routes/policies.js` — policy and approval endpoints.
- `public/experiments.html` and browser JavaScript — solution-tree dashboard.

These are proposed boundaries; implementation should follow the repository’s current structure where equivalent modules already exist.

## 11. Data model

### Product

```json
{
  "id": "rice-5kg",
  "name": "Rice 5kg",
  "category": "grocery",
  "unitCost": 280,
  "sellingPrice": 340,
  "shelfLifeDays": 180
}
```

### Policy candidate

```json
{
  "id": "policy-0042",
  "parentId": "policy-0017",
  "runId": "run-2026-001",
  "kind": "reorder",
  "rules": {
    "lookbackDays": 21,
    "serviceLevel": 0.92,
    "weekendMultiplier": 1.15,
    "maxOrderValue": 15000
  },
  "status": "evaluated",
  "changeSummary": "Adds weekend demand weighting and a cash cap"
}
```

### Evaluation result

```json
{
  "policyId": "policy-0042",
  "split": "holdout",
  "profit": 96750,
  "stockoutEvents": 12,
  "excessInventoryValue": 18400,
  "cashExposure": 42000,
  "creditRiskBreaches": 0,
  "passedSafetyChecks": true
}
```

## 12. Evaluation strategy

### Baselines

At minimum compare against:

1. Fixed reorder point.
2. Moving-average demand with safety stock.
3. The best discovered policy.

### Dataset splits

- **Discovery:** used to generate and search candidates.
- **Validation:** used to choose candidates during the run.
- **Holdout:** hidden from candidate selection until final evaluation.

### Required evaluator checks

- deterministic replay;
- stock cannot become negative unless explicitly modeled as lost sales;
- orders cannot exceed cash or configured quantity limits;
- no candidate can access data outside its assigned split;
- baseline results are reproducible;
- malformed policies fail safely;
- a policy with better profit but unacceptable safety metrics cannot be promoted.

### Suggested composite score

```text
score =
  profit
  - stockoutPenalty
  - excessInventoryPenalty
  - wastePenalty
  - creditRiskPenalty
  - constraintViolationPenalty
```

The dashboard must show the individual metrics so users can understand trade-offs instead of seeing only one opaque number.

## 13. API outline

Proposed endpoints:

- `GET /api/experiments` — list experiments.
- `POST /api/experiments` — create an experiment.
- `POST /api/experiments/:id/run` — start or resume a run.
- `GET /api/experiments/:id/tree` — retrieve solution-tree nodes.
- `GET /api/experiments/:id/results` — retrieve metric results.
- `GET /api/policies/:id` — inspect a policy and lineage.
- `POST /api/policies/:id/approve` — approve a candidate in the demo environment.
- `POST /api/policies/:id/rollback` — restore a previous approved policy.
- `GET /api/experiments/:id/export` — download the evidence summary.

## 14. User interface requirements

The MVP dashboard should contain:

1. **Experiment setup:** dataset, scenario, objective, budget, and seed.
2. **Baseline card:** current policy and baseline metrics.
3. **Live run status:** candidates evaluated, failures, and current best.
4. **Solution tree:** nodes, branches, lineage, and scores.
5. **Comparison view:** baseline versus selected candidate across all metrics.
6. **Policy detail:** rules, change summary, representative events, and tests.
7. **Promotion dialog:** explicit approval with warnings and rollback information.

## 15. Build plan

### Phase 1 — Foundation

- Confirm existing ShopLedger domain interfaces.
- Add synthetic fixtures and deterministic simulator.
- Implement baseline policy and metric calculations.
- Add focused tests.

### Phase 2 — Policy experimentation

- Add structured policy schema.
- Add candidate generation.
- Add isolated evaluation and validation/holdout splits.
- Persist runs, candidates, and results.

### Phase 3 — Evolution and dashboard

- Add archive and branching search.
- Add experiment APIs.
- Add solution-tree and comparison UI.
- Add failure and safety reporting.

### Phase 4 — Evidence and polish

- Add approval and rollback.
- Add exportable evidence pack.
- Add reproducible quick demo.
- Add documentation, screenshots, and deployment instructions.

## 16. Acceptance criteria

The MVP is complete when:

- a clean checkout can start the app and run the demo;
- the demo generates at least three candidate policies;
- candidates are evaluated in isolated replay runs;
- the dashboard displays a visible branching history;
- baseline, validation, and holdout results are shown;
- the winning candidate passes all safety checks;
- a human must approve before activation;
- rollback restores the previous policy;
- tests cover successful, invalid, unsafe, and failed-policy cases;
- no checked-in real customer data, credentials, or production records are used;
- the evidence export documents the complete lifecycle.

## 17. Risks and mitigations

| Risk | Mitigation |
|---|---|
| The project looks like a generic inventory chatbot | Lead with policy discovery, solution trees, and holdout proof |
| The simulator is unrealistic | Document assumptions and include multiple scenarios |
| Search overfits the discovery dataset | Keep a genuine holdout split and never expose it during search |
| Model-generated policy is unsafe | Use a constrained schema and external safety gates |
| Results are hard to trust | Show deterministic metrics, lineage, and representative events |
| Scope becomes too large | Ship reorder-policy evolution first; add pricing and credit later |
| No real shop data is available | Use synthetic fixtures and clearly label them |

## 18. Competition narrative

### The problem

Small retailers cannot afford a data-science team, yet their most important decisions are dynamic and cash-sensitive.

### The insight

An LLM should not be trusted to guess the right order directly. It should propose decision policies that a deterministic simulator can test.

### The product

KhataPilot evolves, evaluates, explains, and safely promotes retail policies.

### The proof

The demo shows a baseline, competing branches, measurable improvement, unseen-data validation, safety gates, and rollback.

### The human role

The shop owner remains the decision-maker. AI searches the policy space; the owner approves the result.

## 19. Evidence pack requirements

The final submission should include:

- public GitHub repository;
- `AGENTS.md` with project instructions;
- architecture diagram;
- PRD/BRD and implementation plan;
- screenshots or short demo video;
- reproducible seed and demo command;
- baseline versus evolved-policy results;
- validation and holdout methodology;
- test output;
- safety and rollback explanation;
- record of Codex usage, model choices, and meaningful iterations;
- deployment or runnable-release instructions.

## 20. Open decisions before implementation

1. Whether the first MVP optimizes only reorder policies or also coupons.
2. Whether the policy engine uses JSON rules, JavaScript modules, or both.
3. Whether experiment results are persisted in JSON files or a separate local store.
4. Whether the first dashboard is server-rendered HTML or a richer browser client.
5. Which single primary metric is used for the competition demo: profit, service level, or a weighted score.

### Recommended decisions

- Start with reorder policies only.
- Use a constrained JSON policy format.
- Keep the first run store separate from `data/db.json`.
- Reuse the existing lightweight browser UI style.
- Use weighted score as the ranking metric while always showing the individual metrics.
