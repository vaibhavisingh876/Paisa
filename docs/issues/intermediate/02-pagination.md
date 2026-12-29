# Paginate the transactions list with a Load more button

**Area:** backend + frontend · **Difficulty:** intermediate

## Context

`GET /api/transactions` currently returns **every** matching row and the Transactions page renders all of them. That is fine for a few dozen entries, but a year of daily spending is hundreds of rows: the initial response gets large, the table gets long, and stacked mobile rows make the page feel heavy.

## Current behaviour

- `listTransactions(db, query)` in `server/src/services/transactions.js` supports `month`, `type`, `category` and `q`, orders by `occurred_on DESC, id DESC`, and returns an array. The route wraps it as `{ transactions, total: transactions.length }`.
- The Transactions page shows “N transactions” (with “match your filters” when filters are active) and renders the whole list. There is no limit, offset or cursor.
- Editing or deleting a row reloads the list from the API; adding a transaction happens in a modal on the same page (or on Overview).
- Summary (`/api/summary`) and budgets are separate endpoints and should not change.

## Scope

- **API:** add pagination to `GET /api/transactions` — for example `limit` (default 20, max 100) and `offset` (default 0), or an opaque cursor. Response becomes `{ transactions, total, limit, offset }` (add `hasMore` if you like). Validate bad values with clear `400` messages (`limit must be between 1 and 100`, etc.).
  - `total` must remain the count of **all** rows matching the filters, not the page size.
  - Keep the existing default ordering deterministic (`occurred_on DESC, id DESC`) so pages never duplicate or skip rows.
- **Frontend:**
  - Load the first page on mount/filter change; append the next page when **Load more** is pressed. Do not use infinite scroll.
  - Show a count like “Showing 20 of 57 transactions” (keep it accurate with and without filters, and keep the existing screen-reader `aria-live` behaviour from double-announcing on every append).
  - Change filters, search or month → reset to the first page and replace (not append) results.
  - After editing a row, refresh the loaded pages (or just that row) without collapsing back to page one; after deleting a row, update the list and counts sensibly (re-fetch the currently loaded range; if the visible page is now empty and pages remain, load the next batch or step back).
  - Keep **Export CSV** (if present) exporting *all* matching rows, not only the loaded page — note this interaction in the PR.
  - The Load more button shows a busy state while loading and is hidden when everything is loaded. If loading the next page fails, keep the current rows and show a retry notice.
- Update README API notes and add tests in `server/test/transactions.test.js` (or a new file).

## Acceptance criteria

- [ ] `GET /api/transactions?limit=20&offset=0` returns at most 20 rows and the full filtered `total`.
- [ ] Paging through with offset 0, 20, 40 … returns every row exactly once in the same order (test with a generated dataset larger than two pages).
- [ ] Invalid `limit`/`offset` values return `400` with a helpful message.
- [ ] Filters combine correctly with pagination.
- [ ] On the Transactions page: Load more appends rows, filters reset paging, edit/delete keep the list consistent, and the count text is accurate for both zero, one and many results.
- [ ] Mobile and desktop layouts still render correctly, and the summary/empty/error states are not regressed.
- [ ] `npm test` and `npm run build` pass; README updated.

## Hints

- SQLite: `LIMIT ? OFFSET ?` plus a separate `SELECT COUNT(*)` with the same `WHERE` clause. Build the `WHERE`/params once in `listTransactions` and reuse them.
- Because transactions are inserted with an auto-increment `id` and ordering ties break on `id`, offset paging is stable for normal use; mention in the PR what happens if a row is inserted between page loads.
- On the client, keep an accumulated `items` array separate from `total`, and guard against out-of-order responses with a request counter or `AbortController` pattern already used elsewhere in the page.

## Out of scope

- Pagination for the Overview recent list (it is intentionally the latest 6) or the summary endpoint.
- Virtualised scrolling.
- Changing the default page size of the summary trend.
