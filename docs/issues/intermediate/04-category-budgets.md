# Add per-category monthly budgets

**Area:** backend + frontend · **Difficulty:** intermediate

## Context

Paisa has one monthly spending limit (`settings.monthly_budget_paise`) shared across all expenses. That tells you whether the month as a whole is on track, but not *where* the overspending is coming from — “Rent” is fixed, while “Food & Dining” and “Shopping” are the categories people actually want guardrails on. A per-category budget turns the existing “Spending by category” breakdown on the Budgets page into an actionable guide.

## Current behaviour

- The global budget is read/written through `GET /api/budget` and `PUT /api/budget` (`{ monthlyBudgetPaise: number | null }`), stored in `settings`.
- `GET /api/summary?month=YYYY-MM` returns `budgetPaise`, `categoryBreakdown` (expense categories with `totalPaise` and `count`, ordered by total desc) and `trend`.
- The Overview budget banner and the Budgets page main card compute status from the global budget: `is-ok` (< 80%), `is-warning` (≥ 80%), `is-over` (spent > budget). The Budgets page lists every expense category with its bar, share and transaction count.
- Budgets are one number for every month; there is no per-category limit and no month-specific budget history.

## Scope

- **Database:** add a `category_budgets` table, e.g. `(category TEXT PRIMARY KEY, limit_paise INTEGER NOT NULL CHECK (limit_paise > 0), updated_at TEXT)`. Decide whether budgets are global-per-category (simplest, consistent with the existing global budget, which is not month-specific) or keyed by month — document the choice; if you key by month, keep the existing global budget behaviour compatible.
- **API** (suggested; adjust naming to fit the existing style):
  - `GET /api/budgets` → `{ monthlyBudgetPaise, categoryBudgets: [{ category, limitPaise }] }` (or extend `/api/budget`).
  - `PUT /api/budgets/categories/:category` `{ limitPaise }` → set/replace; `{ limitPaise: null }` or `DELETE` → remove.
  - Validate: category must be a valid **expense** category, limit is a positive integer paise ≤ ₹1,00,00,000, and the sum of category limits is not silently required to equal the monthly budget (show a hint if they differ, don’t block).
  - Include the category limits (or computed per-category status) in `GET /api/summary` so the Overview and Budgets pages do not need extra requests.
- **Frontend:**
  - Budgets page: on each expense category row add a small “Set limit” / edit control (inline or mini modal) and show budget vs spent with the same ok/warning/over thresholds when a limit exists; show remaining or over amount. Categories without a limit keep today’s simple bar.
  - Overview: show a compact “Category budgets” summary only when at least one category limit exists (for example top 3 over/near-limit categories, linking to Budgets). Do not clutter the banner when none are set.
  - Removing a category limit restores the plain row; errors use inline fields + focus, success uses toasts.
- Update the README (schema, endpoints) and add tests covering set/update/remove, invalid category, income category rejection, invalid amounts and the summary response.

## Acceptance criteria

- [ ] Setting a category limit persists across reloads and shows spent / limit / remaining (or over) on the Budgets page.
- [ ] Status thresholds match the global budget (≥ 80% warning, over 100% over) and are exposed to assistive tech via the existing progress-bar semantics.
- [ ] Income categories and unknown categories are rejected with `400`.
- [ ] Removing a limit works and the UI returns to the plain breakdown.
- [ ] Health of the global budget banner/card is unchanged for users who never set a category limit.
- [ ] Summary endpoint returns the new data without breaking existing fields; all existing tests still pass.
- [ ] `npm test` and `npm run build` pass; README updated.

## Hints

- Reuse the validation constants in `server/src/lib/constants.js` (`MAX_AMOUNT_PAISE`) and the same error-message tone as `setBudgetPaise`.
- On the Budgets page, category rows are built from `summary.categoryBreakdown`; join the limits client-side by category name.
- If custom categories (separate issue) lands first, reference categories by name from the table so the two features compose.

## Out of scope

- Rollover budgets, envelope budgeting or week-by-week pacing.
- Automatic alerts/notifications.
- Budget history charts (only the current setting).
