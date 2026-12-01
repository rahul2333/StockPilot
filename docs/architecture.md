# StockPilot Solution Architecture

```mermaid
flowchart LR
    U[Shop owner / reviewer] -->|Open dashboard| UI[Browser dashboard\npublic/index.html\npublic/app.js]
    UI -->|POST /api/experiments| API[Node HTTP server\nserver.js]
    API --> SC[Scenario generator\nlib/scenarios.js]
    SC --> DATA[(Synthetic shop data\n84 days of sales)]
    API --> SEARCH[Policy search\nlib/search.js]
    SEARCH --> BASE[Baseline policy\nlib/policy.js]
    SEARCH --> BRANCH[Candidate branches\nreorder rules]
    BASE --> EVAL[Evaluation harness\nlib/evaluator.js]
    BRANCH --> EVAL
    DATA --> EVAL
    EVAL --> VALIDATE[Policy validation\nsafety limits]
    VALIDATE --> SIM[Replay simulator\nlib/simulator.js]
    SIM --> METRICS[Metrics\nprofit · stockouts · excess stock\ncash exposure · risk]
    METRICS --> SCORE[Composite score]
    SCORE --> ARCHIVE[Candidate archive\nlineage and best policy]
    ARCHIVE --> UI
    UI -->|Compare and review| APPROVE[Future: human approval\nand rollback]
```

## Runtime flow

1. The browser sends an experiment request to `server.js`.
2. `scenarios.js` creates deterministic synthetic sales data.
3. `search.js` starts with the baseline policy and creates branches.
4. `evaluator.js` validates each policy and runs it through the simulator.
5. `simulator.js` replays sales, inventory, orders, cash, and stockouts.
6. Metrics are combined into a score.
7. The browser displays the best candidate and its validation/holdout results.

The future production architecture will add persistent experiment storage, LLM-assisted policy generation, a solution-tree view, approval gates, and rollback. Candidate policies must remain sandboxed and must never directly mutate production orders.

## Detailed implemented architecture

```mermaid
flowchart TD
    OWNER[Shop owner / reviewer]
    BROWSER[Browser dashboard\npublic/index.html\npublic/app.js\npublic/style.css]
    SERVER[HTTP API\nserver.js]
    STORE[Experiment evidence store\nlib/experiment-store.js\ndata/experiments.json]

    OWNER --> BROWSER
    BROWSER -->|POST /api/experiments| SERVER
    SERVER --> CREATE[createExperiment()]
    CREATE --> SEEDS[Scenario set\nseed 42 · seed 7 · seed 99]
    SEEDS --> SCENARIOS[Scenario generator\nlib/scenarios.js]
    SCENARIOS --> DATA[Deterministic shop scenarios\nproducts · sales · prices · lead times]

    CREATE --> RECURSIVE[Recursive researcher\nlib/agent.js]
    RECURSIVE --> BASEAGENT[Agent baseline\nsearch steps · branch width\npolicy-change increments · memory]
    BASEAGENT --> EVALAGENT[evaluateAgent()]
    RECURSIVE --> VARIANTS[Propose agent variants\nBroader search\nCash-aware search\nWeekend-aware search]
    VARIANTS --> EVALAGENT

    EVALAGENT --> SEARCH[Policy search\nlib/search.js]
    SEARCH --> BASEPOLICY[Baseline policy\nStandard 7-day Reorder]
    SEARCH --> POLICYGEN[Candidate policy generation\nlib/policy.js]
    POLICYGEN --> P1[Longer Demand Window]
    POLICYGEN --> P2[Weekend Demand Buffer]
    POLICYGEN --> P3[Lower-Order-Cap Reorder]

    BASEPOLICY --> EVAL[Policy evaluation\nlib/evaluator.js]
    P1 --> EVAL
    P2 --> EVAL
    P3 --> EVAL
    DATA --> EVAL

    EVAL --> VALIDATE[Safety validation\nlookback limits\norder limits\nmultiplier limits]
    VALIDATE --> SIM[Replay simulator\nlib/simulator.js]
    SIM --> REPLAY[Chronological shop replay\nsales · orders · inventory\ncash · stockouts]
    REPLAY --> METRICS[Business metrics\nprofit · stockouts\nreplenishment spending\nexcess stock · credit risk]
    METRICS --> SCORE[Composite validation score]
    SCORE --> SELECT[Select best policy\nusing discovery/validation data]

    SELECT --> MEMORY[Agent memory and archive\nagent lineage · rejected variants\naccepted variants · reasons]
    MEMORY --> VARIANTS

    SELECT --> HOLDOUT[Final holdout evaluation\nunseen period and scenarios]
    HOLDOUT --> GATE{Holdout profit > baseline\nand profit > 0?}
    GATE -->|No| REJECT[Do not promote\nshow learning result only]
    GATE -->|Yes| PROMOTE[Promote researcher and policy\nfor review]

    PROMOTE --> FINAL[Final dashboard experiment\nprimary scenario results]
    REJECT --> FINAL
    FINAL --> STORE
    FINAL --> RESPONSE[JSON response]
    RESPONSE --> BROWSER
    STORE --> LATEST[GET /api/experiments/latest]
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

- `lib/scenarios.js` controls reproducible synthetic inputs.
- `lib/policy.js` controls the allowed policy space and safety limits.
- `lib/simulator.js` controls the virtual shop and accounting.
- `lib/evaluator.js` controls scoring and safety results.
- `lib/search.js` controls policy branching and selection.
- `lib/agent.js` controls recursive researcher variants and promotion.
- `lib/experiment-store.js` preserves the experiment evidence locally.
- `public/app.js` translates results into retailer-facing decisions.
