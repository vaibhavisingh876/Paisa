## Summary

Let a group export its expenses and balances as CSV files that open cleanly in Excel, Google Sheets, or Numbers.

## Current state

There is no export functionality. The API only returns JSON. All data needed for exports is available in the group detail service (`server/src/services/groups.js`).

## What to build

### Server

1. **`GET /api/groups/:id/export/expenses.csv`**
   - Header row: `Date,Title,Category,Paid By,Amount (INR),Notes,Split Details` (you may adjust column names slightly — keep them clear and stable).
   - One row per expense, ordered newest first (same as the UI).
   - `Amount (INR)` as a plain decimal number with 2 decimals, e.g. `2400.00` (no `₹`, no thousands separators, so spreadsheets treat it as a number).
   - `Split Details` lists each participant and their share, e.g. `Aarav Sharma: 600.00; Diya Patel: 600.00; ...` (deterministic order).
2. **`GET /api/groups/:id/export/balances.csv`**
   - Header row: `Member,Paid (INR),Owed (INR),Net (INR),Status` where `Status` is `Gets back`, `Owes`, or `Settled up` and `Net (INR)` is signed (e.g. `-809.17`, `4890.84`, `0.00`).
   - One row per member, ordered like the UI balances (or alphabetical — document it).
3. **Correct CSV formatting (the core of this task):**
   - RFC 4180-style escaping: wrap a field in double quotes if it contains a comma, double quote, `\r`, or `\n`; double any embedded quotes (`"` → `""`).
   - Protect against spreadsheet formula injection for user-supplied text starting with `=`, `+`, `-`, or `@` (e.g. prefix with a single quote `'`) — document this choice.
   - Safe/boring filenames: derive from the group name, lowercase, non-alphanumerics → hyphens, e.g. `goa-trip-2026-expenses.csv`, and set headers:
     - `Content-Type: text/csv; charset=utf-8`
     - `Content-Disposition: attachment; filename="goa-trip-2026-expenses.csv"`
   - Consider a UTF-8 BOM only if you verify Excel needs it — document your decision (no BOM is fine for most modern tools).
4. Unknown group → `404` JSON (existing error style). Use a small, well-named helper module (e.g. `server/src/lib/csv.js`) with pure functions.
5. Add smoke tests: headers/status, correct row counts, a title/note containing a comma, a double quote, and a newline is escaped correctly, formula-prefixed input is neutralised, `404` for unknown groups.

### Client

- Add export actions on the group page — e.g. an "Export" split menu or two secondary buttons ("Export expenses (CSV)", "Export balances (CSV)") near the group header/expenses card. Ensure they remain usable on mobile and are keyboard accessible.
- Download via the API URLs. If you use `<a href download>` note that server errors won't be visible; if you use `fetch` + `Blob` + `URL.createObjectURL`, show a friendly inline error when the request fails (and revoke the object URL afterwards). Either approach is acceptable — pick one and keep it simple.
- Export must include **all** expenses and balances, regardless of any active client-side filters or pagination.

### Docs

- Update the README API table with both export endpoints.

## Acceptance criteria

- [ ] Both endpoints return `200` with the right `Content-Type` and `Content-Disposition` headers and non-empty CSV bodies.
- [ ] Opening the files in Excel/Google Sheets/LibreOffice shows correctly separated columns, numeric amounts, and clean text.
- [ ] Commas, quotes, and newlines in titles/notes are escaped correctly; values starting with `= + - @` are neutralised.
- [ ] Amounts in CSV are plain decimals with 2 places (`2400.00`), no currency symbols or grouping separators.
- [ ] Balances CSV values match the group page and the signed net column is consistent with `Status`.
- [ ] UI buttons download the correct files for the selected group; failures surface a visible error; buttons are accessible and mobile-friendly.
- [ ] Smoke tests cover formatting/escaping edge cases and 404; `npm test` and `npm run build` pass.
- [ ] README API table updated.

## Hints

- Write a tiny `csvEscape(value)` + `toCsv(rows)` helper and unit-test it directly with `node:test`.
- Use `paise / 100` with `.toFixed(2)` for plain decimal output — but never use floats for balance *math*; only for formatting at the edge.
- Route order matters: define the export routes on the groups router so they don't collide with `/:groupId/expenses`.
- You can test downloads with `curl -i` first, then check them in a spreadsheet app.

## Out of scope

- PDF exports, Excel `.xlsx` workbook generation, or zipped bundles.
- Date-range or filtered exports.
- Background/async export jobs and emails.
