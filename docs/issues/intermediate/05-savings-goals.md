# Add savings goals with contributions

**Area:** backend + frontend · **Difficulty:** intermediate

## Context

Paisa answers “where did my money go this month?” (spending by category, budget) and “how much did I keep?” (net saved + savings rate on Overview). It does not answer “am I actually saving toward the things I care about?” — an emergency fund, a laptop, a trip. A small savings-goals feature lets a user set targets and record money put aside, without turning Paisa into a full ledger or bank sync.

## Current behaviour

- Monthly overview (`GET /api/summary`) computes income, expenses and net (`income − expenses`), and the Overview page shows net saved and a savings rate (`net / income`).
- There is no goals table, endpoint or page; navigation has three items: Overview, Transactions, Budgets.
- All amounts are integer paise and INR only.

## Scope

- **Database:** add two tables (names are suggestions):
  - `goals (id, name, target_paise, target_date NULL, note, created_at, archived_at NULL)`
  - `goal_contributions (id, goal_id REFERENCES goals(id) ON DELETE CASCADE, amount_paise, contributed_on, note, created_at)` — a contribution is money the user has set aside; keep it explicit rather than deriving it from transactions, so the feature works without changing the transactions schema. (A future issue can link contributions to transfers; do not build that now.)
- **API** (follow existing service/route/validation patterns):
  - `GET /api/goals` → list with `savedPaise` (sum of contributions) and `targetPaise`; include `archived` or exclude archived by default (`?includeArchived=true`).
  - `POST /api/goals` `{ name, targetPaise, targetDate?, note? }` → 201.
  - `PATCH /api/goals/:id` → edit name/target/date/note; `DELETE /api/goals/:id` → remove (cascade contributions) or archive — pick one and document; a confirmation is required in the UI either way.
  - `POST /api/goals/:id/contributions` `{ amountPaise, contributedOn?, note? }` → 201; `DELETE /api/goals/:id/contributions/:contributionId` → 204.
  - Validation: name required ≤ 80 chars; target and contribution positive integer paise ≤ ₹1,00,00,000; contribution date valid `YYYY-MM-DD` (default today); goal id 404 `Goal not found.`; contributions may exceed the target (allowed — show “Goal reached” and any extra).
- **Frontend:**
  - Add a **Goals** route (`/goals`) with a top-bar navigation entry (currently 3 items in `.topnav`; ensure all 4 fit cleanly down to 360px width).
  - Goals page: summary strip (total saved / total target / goals reached), a card per goal with progress bar (`role="progressbar"`, `aria-valuetext`), saved vs target, remaining, target date if set, recent contributions, and actions: **Add money**, **Edit**, **Delete/Archive**.
  - Create/edit goal in the existing `Modal` pattern with the same validation and focus behaviour as the transaction form; contribution entry can be a small modal (amount + date + optional note) with quick amount chips (₹500, ₹1,000, ₹2,500) if you like.
  - Empty state when no goals exist, skeletons while loading, error card with Retry on failure, toasts for success and failure.
  - Keep the Overview unchanged except optionally a one-line link/card (“N active goals · ₹X of ₹Y saved”) — do not clutter the stats.
- Update README (schema, endpoints, feature list) and add server tests for all endpoints and validation.

## Acceptance criteria

- [ ] Creating a goal, adding two contributions and deleting one shows the correct saved amount and progress at every step, persisted after reload.
- [ ] Progress percentage is clamped to 0–100% for the bar; “Goal reached” state appears at ≥ 100% and the saved amount keeps counting correctly above the target.
- [ ] Validation and 404 messages are clear and consistent with the rest of the API; invalid bodies return `400`, unknown goal returns `404 Goal not found.`
- [ ] Deleting a goal asks for confirmation in the UI and removes its contributions.
- [ ] New page works from 320px to wide desktop, with keyboard and screen reader (labels, progress semantics, focus handling in modals).
- [ ] Existing pages/tests are unaffected; `npm test` and `npm run build` pass; README updated.

## Hints

- `server/src/services/budget.js` and `routes/budget.js` are the smallest complete examples of the service/route pattern; `transactions.js` shows validation helpers from `lib/validation.js` (`readRequiredText`, `readOptionalText`, `isValidIsoDate`).
- Use `db.transaction(...)` if deleting a goal or adding a contribution touches more than one statement.
- Primary navigation lives in `.topnav` inside `client/src/components/AppShell.jsx` and `client/src/styles.css` — update spacing and check 360px width.
- Load goals in one request; the list is small.

## Out of scope

- Auto-allocating monthly surplus to goals or linking contributions to specific transactions.
- Bank sync, interest calculations or forecasting.
- Shared goals or multiple users.
