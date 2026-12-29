# Let users create and manage their own categories

**Area:** backend + frontend · **Difficulty:** intermediate

## Context

Categories are currently fixed lists: 10 expense categories and 6 income categories. They live in two places that must be kept in sync — `server/src/lib/constants.js` and `client/src/constants.js` — and the client also maps each name to an icon tile in `CATEGORY_META`. A user who wants “Pets”, “Investments” or “Side hustle” has to misuse “Other”.

## Current behaviour

- Server validates `category` against `EXPENSE_CATEGORIES` / `INCOME_CATEGORIES` per type and returns `Category must be a valid <type> category.` otherwise.
- `GET /api/meta` returns `{ currency, expenseCategories, incomeCategories, maxAmountPaise }`.
- `TransactionModal` renders category tiles with `CategoryIcon` using `CATEGORY_META`; unknown names would fall back to a generic look in `CategoryIcon.jsx`.
- The Transactions filter dropdown lists categories from the client constants; the Overview and Budgets breakdowns group by whatever string is stored in `transactions.category`.
- The `transactions.category` column is plain text (no foreign key).

## Scope

- **Database:** add a `categories` table (`id`, `name` unique case-insensitively, `type` in income/expense, `tone`/`icon` choice, `sort_order`, `created_at`) and apply the schema on open. Decide and document how the built-in categories are provided on first run (for example created lazily by a migration/seed function on an empty table, or kept as immutable built-ins alongside user rows) — **transactions must still start empty**; only the category list gets defaults.
- **API:**
  - `GET /api/categories` (optionally `?type=expense`) → list ordered for display.
  - `POST /api/categories` `{ name, type, icon?, tone? }` → 201; validate name (trimmed, 1–40 chars, unique per type, clear error messages).
  - `PATCH /api/categories/:id` → rename / change icon or tone.
  - `DELETE /api/categories/:id` → only when no transaction uses it, or require a `?replaceWith=<categoryId|name>` that reassigns existing transactions in one SQLite transaction. Built-ins should behave predictably (e.g. allow rename/reassign only if you keep historical rows consistent).
  - `GET /api/meta` should return categories from the database (keeping `expenseCategories` / `incomeCategories` shape so the client does not break).
- **Validation:** transaction create/update and the category filter must validate against the stored categories for that type, not the hard-coded arrays. Keep the same error message style.
- **Frontend:**
  - Load categories from `/api/meta` (or `/api/categories`) on app start / modal open instead of importing static arrays.
  - Category tiles use the stored icon/tone; the picker still defaults sensibly.
  - Add a lightweight **Manage categories** surface (for example a modal opened from the category fieldset “Edit categories” link, or a small section on the Budgets page — document your choice) to add, rename, recolour and delete/reassign categories, with validation errors and a confirmation when deleting one that is in use.
  - The Transactions category filter must reflect the live list.
- Update README (schema + endpoints) and add server tests for create/rename/delete/reassign, duplicate names, invalid type and using a custom category in a transaction.

## Acceptance criteria

- [ ] A new expense category created in the UI appears immediately in the transaction form, in the list and breakdowns after a transaction uses it, and in the Transactions filter.
- [ ] Income and expense categories are kept separate; using an expense category on an income transaction is rejected by the API with `400`.
- [ ] Duplicate names (case-insensitive) and empty/overlong names are rejected with clear messages.
- [ ] Deleting a category that is in use is either blocked with an explanation or reassigns its transactions atomically (no orphaned category strings, no partially updated rows).
- [ ] First run still starts with **zero transactions**; the default categories look identical to today.
- [ ] Existing tests pass after updating them for any changed validation; new tests cover the category API.
- [ ] `npm test` and `npm run build` pass; README updated.

## Hints

- Do the schema change in `server/src/schema.sql`; there is no migration framework, so `npm run db:reset` is the documented upgrade path (say so in the PR). Make sure `openDb` still works on a fresh `:memory:` database used by tests.
- SQLite `UNIQUE(type, name COLLATE NOCASE)` gives you case-insensitive uniqueness in one line.
- Keep `CATEGORY_META` icon names as the vocabulary (`food`, `home`, `car`, `bag`, `zap`, `heart`, `play`, `plane`, `book`, `circle`, `briefcase`, `laptop`, `building`, `percent`, `gift`) and let users pick from those tones/icons; add a fallback icon for unknown values.

## Out of scope

- Custom icons uploaded by the user.
- Sub-categories / category hierarchies.
- Per-category budgets (separate issue — but leave the schema friendly to it).
