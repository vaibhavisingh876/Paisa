# Write docs/ARCHITECTURE.md

**Area:** documentation · **Difficulty:** beginner · **Good first issue**

## Context

The README explains how to run Paisa and what the API returns, but there is no single document that explains **how the system fits together** for a new contributor. The codebase is deliberately small (Express + SQLite API in `server/`, React + Vite client in `client/`), which makes it a great first contribution to document it accurately.

## What to write

Create `docs/ARCHITECTURE.md` covering:

1. **System overview** — a short paragraph and a simple ASCII or Mermaid diagram of browser → Vite dev server / static build → Express API (`/api/*`) → SQLite file (`server/data/paisa.db`).
2. **Repository layout** — what lives in `client/src/pages`, `client/src/components`, `client/src/utils`, `client/src/context`; and in `server/src/routes`, `server/src/services`, `server/src/lib`, `server/src/scripts`.
3. **Request flow** — follow one real request end to end, for example “add a transaction”: `TransactionModal` validates and converts rupees to paise → `client/src/api.js` POSTs to `/api/transactions` → `routes/transactions.js` → `services/transactions.js` validates and writes → response → list/summary refresh. Follow a second one: loading the Overview (`GET /api/summary?month=YYYY-MM`).
4. **Data model** — the `transactions` and `settings` tables from `server/src/schema.sql` (columns, constraints, indexes) and why `settings` stores `monthly_budget_paise` as text.
5. **Money representation** — integer paise everywhere; `rupeesToPaise` / `formatINR` in the client; the ₹1,00,00,000 cap (`MAX_AMOUNT_PAISE`); why floating point rupees are never stored.
6. **Validation & error handling** — `HttpError` + the central error handler in `server/src/app.js` (`{ error }` shape, 400/404/413/500 cases), client-side validation in `TransactionModal` / `BudgetsPage`, and how `ApiError` and toast feedback surface failures.
7. **Categories** — where the lists and limits are defined (`server/src/lib/constants.js` and `client/src/constants.js` — keep in sync) and how icons/colours are mapped in `CATEGORY_META`.
8. **Testing strategy** — `server/test/helpers.js` starts the real app on an ephemeral port with an in-memory SQLite database; describe what the existing suites cover and what is not covered yet (no client tests).
9. **Design principles & trade-offs** — single-user, local-first, no auth by design; no seeded data; no build step for the server; plain CSS tokens.

## Acceptance criteria

- [ ] `docs/ARCHITECTURE.md` exists and is linked from `README.md` (for example under “How it works” or “Project structure”).
- [ ] Every file path, table name, column, endpoint and constant mentioned actually exists and is spelled correctly.
- [ ] The request-flow walkthrough is accurate against the current code (not an aspirational design).
- [ ] A new contributor can read the document in ~10 minutes and know where to add a new API endpoint and a new page.
- [ ] No screenshots needed; a text diagram and code excerpts are fine. Use fenced code blocks with language tags.

## Hints

- Read `server/src/app.js`, `server/src/services/transactions.js`, `server/src/services/summary.js`, `client/src/api.js` and `client/src/pages/OverviewPage.jsx` before writing.
- Keep it concise (roughly 150–250 lines). Link to the README for setup instead of repeating it.
- If you notice stale comments or docs while reading, mention them in the PR (fixing them is welcome but optional).

## Out of scope

- Changes to application code.
- Rewriting the README or the issue backlog.
