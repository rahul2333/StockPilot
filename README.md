# StockPilot
An autoresearch engine for smarter small-retail decisions

## Run the dashboard

```text
npm start
```

Then open <http://localhost:3000>. Opening `public/index.html` directly also shows a static preview, but the live experiment API requires the local server.

Each live experiment now runs a constrained recursive research loop: it tests several search strategies across three deterministic shop scenarios, keeps an agent-version archive, and promotes the researcher only when holdout profit beats the baseline.

## Architecture

See [docs/architecture.md](docs/architecture.md) for the solution architecture and runtime flow.
