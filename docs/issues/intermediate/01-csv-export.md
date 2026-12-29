# Export transactions as CSV

**Area:** backend + frontend · **Difficulty:** intermediate

## Context

Paisa stores everything in a local SQLite file but there is no way to get transactions out of the app in a spreadsheet-friendly format. Users want a CSV of a month (for a tax record, an expense report or their own spreadsheet analysis) and of whatever the Transactions page is currently filtered to.

## Current behaviour

- `GET /api/transactions` returns JSON `{ transactions, total }` ordered by `occurred_on DESC, id DESC` and supports `month`, `type`, `category` and `q` filters.
- The Transactions page keeps filters in the URL (`?type=expense&category=Food+%20Dining&q=dinner&month=2026-12`) and renders them through `client/src/api.js` → `api.listTransactions(filters)`.
- There is no download button and no export endpoint.

## Scope

- **API:** add `GET /api/transactions/export` (or `GET /api/transactions?format=csv` — pick one and document it) that accepts the same filters as the list endpoint and responds with `text/csv; charset=utf-8`, a `Content-Disposition: attachment; filename="paisa-transactions-<month|all>.csv"` header, and columns such as:
  `Date,Type,Title,Category,Amount (INR),Notes`
  - Amounts as plain rupee strings with two decimals (e.g. `1250.50`, no ₹ symbol, no thousands separators) so spreadsheets can sum them.
  - Dates as `YYYY-MM-DD`; type as `income` / `expense`.
  - CRLF line endings, RFC 4180 quoting for titles/notes that contain commas, quotes or newlines.
  - Consider a UTF-8 BOM (so Excel on Windows shows ₹/accents correctly) — decide and document.
- **Safety:** neutralise spreadsheet formula injection — if a title, category or note starts with `=`, `+`, `-` or `@`, prefix it with a single quote (`'`) in the CSV output (document this choice).
- **Frontend:** add an **Export CSV** button on the Transactions page that downloads the current filtered result (keep the search text, type, category and month filters in the URL it requests). Show it near the list header/actions, not inside the filter card. While exporting, disable the button and show a busy state; on failure show the usual error toast.
- Because `api.js` normally parses JSON, add a small download helper (fetch → blob → temporary `<a download>`) so error responses in JSON still surface as a readable message.
- Update the README API table and add a short note to the Transactions section.

## Acceptance criteria

- [ ] `curl -OJ "http://localhost:4000/api/transactions/export?month=2026-12&type=expense"` downloads a valid CSV containing only the matching rows.
- [ ] Opening the file in a spreadsheet shows the same number of rows as the UI count for the same filters; columns are separated correctly.
- [ ] Titles and notes containing `,`, `"`, newlines and leading `=` round-trip safely (quoted, no formula execution).
- [ ] Exporting with no matching transactions returns a file with only the header row.
- [ ] Invalid filter values return the same `400 { error }` responses as the list endpoint.
- [ ] The frontend button exports exactly the filters currently applied, is keyboard accessible, and shows a friendly error if the API is down.
- [ ] Server tests cover: filtered export, header-only export, CSV escaping, formula-prefix handling, invalid filter rejection.
- [ ] `npm test` and `npm run build` pass; README updated.

## Hints

- `listTransactions(db, query)` in `server/src/services/transactions.js` already does the filtering and validation — reuse it, then map rows to CSV lines in a small pure helper (easy to unit-test).
- Watch out for route ordering: `/api/transactions/export` must be declared before any `/:id` route if you use a path segment under `/api/transactions` (the current PATCH/DELETE use `/:transactionId`, so a GET on `/export` is fine, but stay explicit).
- Don’t build the CSV by joining raw values; use one escape function for every field.

## Out of scope

- CSV **import** (covered by the import/backup issue).
- PDF or Excel (`.xlsx`) export.
- Background export jobs or emailing files.
