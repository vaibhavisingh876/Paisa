## Summary

Add two new split modes — **percentage** and **shares (weights)** — to both the API and the expense form, with mathematically exact rounding.

## Current state

`POST /api/groups/:id/expenses` supports `splitMode: 'equal'` (with `participantIds`) and `splitMode: 'exact'` (with `splits: [{ userId, amountPaise }]`). The UI has a two-button segmented control in `ExpenseModal.jsx`.

Real groups often split by percentage (e.g. 60/40 by income) or by shares (e.g. 2:2:1:1 for people sharing a room or a scooter).

## What to build

### Server (`server/src/services/groups.js`, `server/src/lib/expenseMath.js`)

Extend `createExpense` with two new modes:

1. **`splitMode: 'percentage'`**
   - Request shape: `percentageSplits` (or `splits` with a clear documented shape — choose one, document it in the README API section and in code) e.g. `[{ userId, percentage }]` where `percentage` is a number with up to 2 decimal places.
   - Rules: every participant must be a group member, no duplicate users, percentages must be > 0, and the total must equal `100` (allow floating-point tolerance only as needed; prefer storing percentages as basis points / hundredths of a percent as integers to avoid float drift). Reject totals that do not equal 100 with a helpful `400`.
2. **`splitMode: 'shares'`**
   - Request shape: e.g. `[{ userId, shares }]` where `shares` is a positive whole number (1, 2, 3 …). Total shares must be > 0. A value of 0 may be rejected or ignored — decide and document.
   - Example: ₹1,200 with shares `{Aarav: 2, Diya: 1, Kabir: 1}` → ₹600, ₹300, ₹300.

**Rounding — the important part:** both modes must produce integer-paise shares that add up to **exactly** `amountPaise`. Implement a shared, pure helper (e.g. `allocateByWeights(amountPaise, [{ userId, weight }])` in `expenseMath.js`):

- compute each raw share as `amountPaise * weight / totalWeight`;
- floor each to whole paise;
- distribute the remaining paise (at most `n − 1`) to the participants with the **largest fractional remainders** (ties broken by input order or user id — be deterministic and document it).

This is the *largest remainder method* (Hamilton's method). Write pure unit tests with `node:test` if you can; if the test suite is still tiny, at minimum add API smoke tests for both new modes, including a case with repeating decimals (e.g. ₹100 split 33.33% / 33.33% / 33.34% or 1:1:1 shares).

Also validate all edge cases: empty arrays, zero/negative weights, unknown members, malformed types — each should produce `400` with a message that tells the user how to fix it.

### Client (`client/src/components/ExpenseModal.jsx`, `client/src/utils/money.js`, styles)

- Extend the segmented control to four modes: **Equally · Exact amounts · By percentage · By shares** (make sure it still fits/wraps nicely on mobile).
- **Percentage mode:** one input per member with a `%` suffix and a live total indicator ("Allocated 90% · 10% left" / "Total must be 100%"), an optional "Split evenly" shortcut that fills equal percentages (e.g. 25% each; handle rounding to 2 decimals summing to 100), and validation errors for totals ≠ 100.
- **Shares mode:** one input per member with a "shares" suffix (whole numbers, step 1), a live preview of the rupee amount each share is worth (e.g. "2 shares = ₹600"), and validation requiring at least one positive share.
- Payloads must match the new API shapes. Keep existing equal/exact flows working unchanged.
- Show the resulting split clearly in the expanded expense details (the stored `expense_splits` already hold paise, so the existing breakdown display works as-is).

### Docs

- Update the "API reference" section in `README.md` with the new payload shapes and one example for each.

## Acceptance criteria

- [ ] `percentage` and `shares` modes work end to end (API + UI) and existing `equal` / `exact` modes are unchanged.
- [ ] Shares always sum exactly to `amountPaise` in both new modes, including amounts that do not divide evenly (verify e.g. ₹100 among 3 equal shares → 33.34, 33.33, 33.33).
- [ ] Invalid weights/percentages/types return `400` with specific, actionable messages.
- [ ] UI has live totals/previews, clear validation, and works in the modal on mobile widths.
- [ ] Server tests cover the happy paths, rounding behaviour, and at least three validation failures.
- [ ] README documents the new API payloads.
- [ ] `npm test` and `npm run build` pass.

## Hints

- Store no new DB columns: all modes ultimately produce `expense_splits` rows in paise. The schema does not need to change.
- A clean approach is to convert every mode into a list of `{ userId, sharePaise }` splits before inserting, so persistence stays identical.
- For percentages with 2 decimals, represent weights as integer hundredths (e.g. 33.33% → 3333, total 10000). That makes the sum check exact.
- Avoid `parseFloat` comparisons for the 100% check — integer math is your friend.

## Out of scope

- Itemised/receipt-based splitting ("who ordered what").
- Unequal weights that change over time or per-expense history.
- Multi-currency conversion.
