# StockPilot Repository Guidelines

StockPilot is a dependency-light Node.js prototype for evolving and evaluating small-retail inventory policies.

## Structure

- `server.js` — HTTP server and API wiring.
- `lib/` — simulator, policy validation, evaluation, search, and experiment persistence.
- `lib/agent.js` — constrained recursive researcher that evolves the search workflow.
- `lib/experiment-store.js` — local experiment evidence persistence.
- `public/` — dashboard assets.
- `test/` — deterministic smoke tests.
- `khata-pilot-prd-brd.md` — product and business requirements.

## Style

Use CommonJS JavaScript, single quotes, semicolons, and `var` to match the originating ShopLedger project. Keep business logic in `lib/`; keep HTTP parsing and responses in `server.js` or future `routes/` modules.

## Safety

- Use synthetic or sanitized data only.
- Never run candidate policies against production records.
- Keep policy execution constrained and deterministic.
- Preserve baseline and rollback behavior.
- Do not commit credentials, customer data, or generated runtime records.

## Verification

- `npm test` runs deterministic smoke tests.
- `npm run demo` runs a small local experiment.
- `npm start` starts the dashboard on port 3000.

Do not treat a policy as promotable unless validation, holdout, and safety checks pass.
The recursive researcher must also beat the baseline on holdout profit before it is marked promoted.
