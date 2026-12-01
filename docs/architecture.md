# StockPilot Solution Architecture

```mermaid
flowchart LR
    U["Shop owner / reviewer"] -->|"Open dashboard"| UI["Browser dashboard<br/>public/index.html<br/>public/app.js"]
    UI -->|"POST /api/experiments"| API["Node HTTP server<br/>server.js"]
    API --> SC["Scenario catalog<br/>lib/scenarios.js"]
    SC --> DATA[("Four named shop scenarios<br/>84 days of sales")]
    API --> SEARCH["Policy search<br/>lib/search.js"]
    SEARCH --> BASE["Baseline policy<br/>lib/policy.js"]
    SEARCH --> BRANCH["Candidate branches<br/>reorder rules"]
    BASE --> EVAL["Evaluation harness<br/>lib/evaluator.js"]
    BRANCH --> EVAL
    DATA --> EVAL
    EVAL --> VALIDATE["Policy validation<br/>safety limits"]
    VALIDATE --> SIM["Replay simulator<br/>lib/simulator.js"]
    SIM --> METRICS["Metrics<br/>profit, stockouts, waste, cash, credit risk"]
    METRICS --> SCORE["Composite score"]
    SCORE --> ARCHIVE["Candidate archive<br/>lineage and best policy"]
    ARCHIVE --> UI
    UI -->|"Compare and review"| APPROVE["Future: human approval<br/>and rollback"]
```

## Runtime flow

1. The browser sends an experiment request to `server.js`.
2. `scenarios.js` creates deterministic named scenarios: Normal demand, Festival spike, Supplier delay, and Cash-constrained shop.
3. `search.js` starts with the baseline policy and creates branches.
4. `evaluator.js` validates each policy and runs it through the simulator.
5. `simulator.js` replays sales, inventory, delayed receipts, expiry, cash, credit exposure, and stockouts.
6. Metrics are combined into a score.
7. The browser displays the best candidate, scenario evidence, and validation/holdout results.

The future production architecture will add LLM-assisted policy generation, a solution-tree view, approval gates, and rollback. Candidate policies must remain sandboxed and must never directly mutate production orders.

## Detailed implemented architecture

```mermaid
flowchart TD
    OWNER["Shop owner / reviewer"]
    BROWSER["Browser dashboard<br/>public/index.html<br/>public/app.js<br/>public/style.css"]
    SERVER["HTTP API<br/>server.js"]
    STORE["Experiment evidence store<br/>lib/experiment-store.js<br/>data/experiments.json"]

    OWNER --> BROWSER
    BROWSER -->|"POST /api/experiments"| SERVER
    SERVER --> CREATE["createExperiment"]
    CREATE --> SCENARIOS["Scenario catalog<br/>lib/scenarios.js"]
    SCENARIOS --> DATA["Named deterministic scenarios<br/>Normal demand<br/>Festival spike<br/>Supplier delay<br/>Cash-constrained shop"]

    CREATE --> RECURSIVE["Recursive researcher<br/>lib/agent.js"]
    RECURSIVE --> BASEAGENT["Agent baseline<br/>search steps, branch width,<br/>policy increments, memory"]
    BASEAGENT --> EVALAGENT["evaluateAgent"]
    RECURSIVE --> VARIANTS["Researcher variants<br/>Broader search<br/>Cash-aware search<br/>Weekend-aware search"]
    VARIANTS --> EVALAGENT

    EVALAGENT --> SEARCH["Policy search<br/>lib/search.js"]
    SEARCH --> BASEPOLICY["Baseline policy<br/>Standard 7-day Reorder"]
    SEARCH --> POLICYGEN["Candidate policy generation<br/>lib/policy.js"]
    POLICYGEN --> P1["Longer Demand Window"]
    POLICYGEN --> P2["Weekend Demand Buffer"]
    POLICYGEN --> P3["Lower-Order-Cap Reorder"]

    BASEPOLICY --> EVAL["Policy evaluation<br/>lib/evaluator.js"]
    P1 --> EVAL
    P2 --> EVAL
    P3 --> EVAL
    DATA --> EVAL

    EVAL --> VALIDATE["Safety validation<br/>lookback, order, multiplier limits"]
    VALIDATE --> SIM["Replay simulator<br/>lib/simulator.js"]
    SIM --> REPLAY["Chronological shop replay<br/>sales, orders, inventory,<br/>cash, receipts, expiry"]
    REPLAY --> METRICS["Business metrics<br/>profit, stockouts, waste,<br/>replenishment spending, credit risk"]
    METRICS --> SCORE["Composite validation score"]
    SCORE --> SELECT["Select best policy<br/>using discovery and validation data"]

    SELECT --> MEMORY["Agent memory and archive<br/>lineage, rejected variants,<br/>accepted variants, reasons"]
    MEMORY --> VARIANTS

    SELECT --> HOLDOUT["Final holdout evaluation<br/>unseen period and scenarios"]
    HOLDOUT --> GATE{"Holdout profit beats baseline<br/>and remains positive?"}
    GATE -->|"No"| REJECT["Do not promote<br/>show learning result only"]
    GATE -->|"Yes"| PROMOTE["Promote researcher and policy<br/>for human review"]

    PROMOTE --> FINAL["Final dashboard experiment<br/>primary scenario results"]
    REJECT --> FINAL
    FINAL --> STORE
    FINAL --> RESPONSE["JSON response"]
    RESPONSE --> BROWSER
    STORE --> LATEST["GET /api/experiments/latest"]
    LATEST --> BROWSER
```

## Recursive improvement loop in plain language

1. The system begins with a baseline researcher configuration.
2. That researcher generates and evaluates retail reorder policies.
3. The system creates alternate researcher configurations, such as a broader search or a weekend-aware search.
4. Each researcher configuration is judged on validation data, not the hidden holdout data.
5. The strongest researcher is retained, while weaker versions and reasons are archived.
6. The retained researcher is evaluated on unseen holdout scenarios.
7. Promotion occurs only when aggregate holdout profit is positive and beats the baseline.

The implementation is intentionally constrained: it evolves search configuration and memory, not unrestricted application code. This keeps the self-improvement loop inspectable and fail-safe.

## Evidence and decision boundaries

- `lib/scenarios.js` controls reproducible named inputs.
- `lib/policy.js` controls the allowed policy space and safety limits.
- `lib/simulator.js` controls the virtual shop, delayed supply, expiry, and accounting.
- `lib/evaluator.js` controls scoring and safety results.
- `lib/search.js` controls policy branching and selection.
- `lib/agent.js` controls recursive researcher variants and promotion.
- `lib/experiment-store.js` preserves the experiment evidence locally.
- `public/app.js` translates results into retailer-facing decisions.
