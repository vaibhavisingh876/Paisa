# Add JSON backup/restore and CSV import

**Area:** backend + frontend · **Difficulty:** advanced

## Context

All of Paisa’s data lives in one local SQLite file (`server/data/paisa.db`). Copying that file while the server is running is risky (WAL mode), and there is no supported way to move data between computers, snapshot it before trying something risky, or bring in history from a spreadsheet or another app. Exporting CSV exists/lands separately; this issue adds a **versioned JSON backup and restore** (the reliable round-trip) and a **CSV import** (the practical on-ramp from spreadsheets) with previews and validation so a bad file can never half-write the database.

## Current behaviour

- No import/export endpoints exist today. Exported CSV (see the CSV export issue) is download-only.
- The database has `transactions` and `settings` (`monthly_budget_paise`), created from `server/src/schema.sql`; tests use in-memory DBs.
- The server error shape is `{ error: string }`; JSON body limit is `100kb`; there is no UI area for data management.
- Deleting the DB via `npm run db:reset` is the only “restore to empty” option.

## Scope

### Backup format
- `GET /api/backup` → JSON download (`Content-Disposition: attachment; filename="paisa-backup-YYYY-MM-DD.json"`), shape:
  ```json
  {
    "app": "paisa",
    "version": 1,
    "exportedAt": "2026-12-29T10:00:00.000Z",
    "data": {
      "transactions": [{ "type": "expense", "title": "Coffee", "amountPaise": 32000, "category": "Food & Dining", "occurredOn": "2026-12-27", "notes": "" }],
      "settings": { "monthlyBudgetPaise": 3000000 }
    }
  }
  ```
  Include any newer tables that have landed (category budgets, goals, tags, recurring rules, rates) if they exist at the time — keep the format additive and bump `version` only for breaking changes. Receipt files may be excluded in v1 (document it) unless you have landed receipt uploads and can include them safely.
- `POST /api/restore` (JSON body, same format; allow up to e.g. 5 MB for this route) with **replace** semantics in a single SQLite transaction: validate everything first (shape, `app`, `version`, every row through the same rules as the live services), then delete existing rows and insert in order, reset sequences, and restore settings. Any invalid row or field aborts with `400` listing the first problems (path/row number + message) and leaves the database **byte-for-byte unchanged**. Reject unknown future versions with a clear message.
- Treat restore as destructive: the UI must require an explicit typed or checkbox confirmation (“Replace all current data with this backup?”), show current vs backup counts before confirming, and offer a “Download current data first” shortcut.

### CSV import
- `POST /api/import/csv?preview=true` (raw `text/csv`, limit e.g. 1 MB / 5,000 rows) and the same endpoint without preview to commit. Accept the format written by the CSV export (`Date,Type,Title,Category,Amount (INR),Notes`, header row required, case-insensitive header matching, optional `Tags` if tags exist).
- Parse RFC 4180 properly: quoted fields, embedded commas/quotes/newlines, CRLF/LF, optional UTF-8 BOM, skip completely blank lines. Undo the export’s formula-injection prefix (`'` before `= + - @`) only when it is clearly the protective prefix.
- Preview returns `{ total, valid, invalid: [{ line, message }], sampleValid: [...first 5] }` and changes nothing. Commit is **all-or-nothing** in a transaction (or explicitly accepts only valid rows if the caller passes `skipInvalid=true` — pick one, document it, and make the UI show exactly what will happen).
- Validate per row with existing rules: date `YYYY-MM-DD` real date, type income/expense, title 1–80 chars, category valid for the type, amount a positive rupee decimal with ≤ 2 decimals and ≤ ₹1,00,00,000, notes ≤ 300 chars. Optional duplicate detection: flag exact duplicates of existing transactions (same date, type, title, amount, category) and let the user choose to skip them.
- Never `eval` or coerce CSV cells into formulas; everything is plain text.

### Frontend
- Add a **Data** area (a modal or section reachable from a “Data & backup” link on the Budgets page — avoid adding a fourth primary nav item if you can): “Download backup (JSON)”, “Restore from backup”, “Import CSV”.
- Restore: file picker → parse on server or read file text and POST → confirmation dialog with counts → success toast + all pages refresh to the restored data; clear inline errors on failure (nothing changed).
- Import CSV: file picker or paste box → Preview table (first few valid rows, count valid/invalid with line numbers and reasons, duplicates count) → Import button (disabled when nothing valid) → success toast with imported count.
- Handle busy/disabled states, large-ish files, wrong file types, and keep all dialogs keyboard accessible following the existing `Modal` patterns.

## Acceptance criteria

- [ ] Backup → reset DB (`npm run db:reset`) → restore reproduces the exact transactions, budget and any other included settings (verify counts, IDs not required to match, amounts and dates exact).
- [ ] Restoring an invalid backup (bad JSON, wrong `app`, unknown `version`, one bad row, negative amount, bad category, wrong type) returns `400` with row/path details and changes **nothing**.
- [ ] A backup of an empty database restores to an empty database with no budget.
- [ ] CSV preview reports correct counts and line numbers for a file containing quoted commas, embedded newlines, a BOM, blank lines, a bad date, a bad amount and an unknown category; nothing is written during preview.
- [ ] Committing a valid CSV imports all rows atomically; a commit containing invalid rows follows the documented all-or-nothing/skip behaviour exactly.
- [ ] Imported data shows correctly on Overview, Transactions and Budgets, and survives a server restart.
- [ ] Server tests cover backup shape, restore round-trip, every validation failure (with “database unchanged” assertions), CSV parsing edge cases, preview vs commit, and size/row limits.
- [ ] README documents the format, endpoints, limits and destructive-restore warning; `npm test` and `npm run build` pass.

## Hints

- Write one CSV parser helper (~60 lines) and test it against nasty inputs; do not split on commas or newlines naively.
- Restore inside `db.transaction(() => { ... })()`; better-sqlite3 rolls back automatically if a function inside throws. Validate before opening the transaction too, for clearer errors.
- The backup endpoint must set `Content-Type: application/json; charset=utf-8` and a download filename; the client can reuse a blob-download helper.
- For tests, `server/test/helpers.js`’s `startTestServer()` gives a fresh in-memory DB per test, so restore tests are isolated.

## Out of scope

- Full SQLite file upload/download or streaming `VACUUM INTO` snapshots.
- Automatic/scheduled backups or cloud sync.
- Importing proprietary formats from other finance apps or PDF statements.
- Merging (only replace for JSON restore; CSV import always appends).
