# Airport Data & Analytics Platform — Working Demo

A self-contained sales prototype that shows a Southeast Asian airport operator what a
**daily-automated, in-house analytics platform** feels like — replacing a 1–2 week manual Excel
reporting cycle. The same numbers, automated daily, owned in-house, and queryable in plain English.

It runs entirely in the browser with **zero external infrastructure** and demos flawlessly offline.
All data is synthetic, generated locally from a fixed seed so the numbers reconcile across the
Ops, Revenue, and Finance marts.

## Run it

```bash
npm install && npm run dev
```

Then open the printed local URL. Nothing else to install or configure.

## Optional: live Claude-powered analytics

The "Ask the platform" box works **fully offline** via a deterministic keyword-matching engine
that covers all the demo questions. To enable live natural-language analytics powered by Claude
(`claude-sonnet-4-6`):

1. Copy `.env.example` to `.env.local`.
2. Paste your key: `VITE_ANTHROPIC_API_KEY=sk-ant-...`
3. Restart `npm run dev`.

The key is read only from the environment variable and is never hard-coded. With no key or no
network, the demo silently falls back to the offline engine — every answer is tagged **Claude** or
**Offline** so you can see which path responded.

## Deploy to Vercel

The repo includes `vercel.json` (framework `vite`, SPA rewrites). Import the repo in Vercel and
deploy — no configuration needed. To enable the live Claude path in production, add
`VITE_ANTHROPIC_API_KEY` as a project Environment Variable.

> Note: the Claude path calls the Anthropic API directly from the browser (demo convenience). The
> offline engine means the demo never depends on it.

## The 6-step demo script

1. **Open the app** → dashboards show stale, 12-day-old "manual Excel" state with an obvious
   freshness problem.
2. **Flip Manual → Automated** (hero toggle) → dashboards snap to same-day fresh.
3. **Click "Run daily pipeline"** → watch records flow Sources → Bronze → Silver → Gold with row
   counts ticking up, ending in a refreshed timestamp.
4. **Walk the three dashboards** (Operations, Commercial, Finance), each landing on one sharp
   insight — including the seeded load-factor dip, the best-yield regional station, and the finance
   reconciliation exception.
5. **Type or click a question** in "Ask the platform" → get a one-sentence answer plus a chart.
6. **Close on Finance**: month-end close went from ~10 days to ~2.

## Re-skin for a new prospect in two minutes

Everything prospect-specific lives in [`src/data/constants.ts`](src/data/constants.ts): the airport
group name, the three station codes/names, the manual-cycle lag in days, the month-end-close
before/after numbers, currency, and the data seed. Change them and the entire prototype re-themes.

## How it's built

- **React + Vite + TypeScript + Tailwind**, single-page app. Charts via **Recharts**.
- **Synthetic data** is generated once at load from a seeded PRNG
  ([`src/data/generate.ts`](src/data/generate.ts)) and kept in memory — no backend, no fetch. A
  flight in Ops shows up in Revenue (retail joined to passenger volume) and Finance (charges keyed
  to AODB triggers), so cross-mart numbers reconcile.
- **Seeded anomalies** the demo can surface: a hub load-factor dip, a regional station that
  out-yields the hub on retail, and a SAP-vs-AODB reconciliation mismatch flagged for review.
- **Conversational analytics** translates a question into a bounded JSON query spec (via Claude, or
  the offline keyword engine) and executes it against the in-memory dataset.

This is a sales prototype, not production: no real GCP/BigQuery/Looker/SAP/RabbitMQ connections, no
auth, no write-back, no streaming. Everything is simulated locally.
