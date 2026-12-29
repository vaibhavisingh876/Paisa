## Summary

Let members record real settlement payments ("Aarav paid Diya ₹500") so balances reflect money that has actually changed hands, and remaining suggestions shrink or disappear.

## Current state

- The group page shows **suggested** transfers (`settlements` in `GET /api/groups/:id`, rendered in `SettleUpPanel.jsx`), but there is no way to mark one as paid. The footnote even says "Actual payments are not recorded yet."
- `computeBalances(members, expenses)` only looks at expenses and their splits.
- There is no `settlements`/`payments` table in `server/src/schema.sql`.

## What to build

### Database

Add a `settlements` table to `server/src/schema.sql`, e.g.:

- `id`, `group_id` (FK → groups, cascade), `from_user` (FK → users), `to_user` (FK → users), `amount_paise` (CHECK > 0), `note` (optional), `settled_on` (`YYYY-MM-DD`), `created_at`.
- Index on `group_id`. Keep CHECKs/FKs consistent with the existing schema style.

### Balances & suggestions (`server/src/lib/balances.js`)

- Extend balance calculation to accept recorded settlements. A payment of `X` from A to B:
  - increases A's **net** by `X` (A owes less / gets back more),
  - decreases B's **net** by `X` (B is owed less).
  - Keep `paidPaise` and `owedPaise` as expense-only stats so the "Paid ₹… · Owes ₹…" lines still mean what they say; only `netPaise` (and therefore settlement suggestions) changes. Document this formula in code comments and in the UI footnote.
- Suggested `settlements` must be recomputed from the adjusted balances, so recording payments makes suggestions shrink or vanish ("Everyone is settled up").

### API

- `POST /api/groups/:id/settlements` with `{ fromUserId, toUserId, amountPaise, settledOn?, note? }`:
  - validate both users are members of the group and are different people;
  - `amountPaise` is a positive integer (reuse the same upper bound as expenses);
  - prevent overpayment: the amount cannot exceed what `fromUserId` currently owes (`-net`) or what `toUserId` is currently owed (`net`). Return `400` with a helpful message such as *"Aarav only owes ₹809.17 right now."* / *"Kabir is only owed ₹4,890.84 right now."*;
  - default `settledOn` to today; validate date format like expenses;
  - insert and return the created payment (`201`).
- `DELETE /api/settlements/:id` — remove a recorded payment (useful for mistakes), `204` on success, `404` otherwise.
- `GET /api/groups/:id` must now include recorded payments (name them clearly, e.g. `payments`, so suggestions remain `settlements`) with payer/payee names, amount, date, note, and use them when computing balances.

### UI

- In `SettleUpPanel.jsx` (or a renamed/extended "Settle up" card):
  - each suggested transfer gets a **"Mark as paid"** button that opens a small confirmation modal (reuse `Modal.jsx`) prefilled with `from`, `to`, and the suggested amount (editable, defaulting to the full amount), today's date, and an optional note/reference (e.g. "UPI ref").
  - show recorded payments below the suggestions with date, `From → To`, amount, optional note, and a "Remove" action with confirmation.
  - update the footnote text to explain that recorded payments reduce balances and suggestions.
- After recording or removing a payment, refresh the group so balances, suggestions, and the payments list all update together.
- Keep keyboard accessibility and mobile friendliness in mind; handle server validation errors inside the modal.

### Tests

Add smoke tests covering: record a valid partial payment (balances and suggestions change correctly), reject an overpayment, reject a payment between non-members or same user, delete a payment and see balances restored, 404 on deleting unknown id.

## Acceptance criteria

- [ ] `settlements` table added; `npm run seed` still works from a fresh database.
- [ ] Recording a payment adjusts the members' net balances and recomputes suggestions; paying everything off shows "Everyone is settled up".
- [ ] Overpayments, self-payments, non-member users, invalid amounts/dates return `400` with specific messages and do not write to the DB.
- [ ] Recorded payments are listed with date, amount, who paid whom, note, and can be removed with confirmation.
- [ ] Reloading the page keeps recorded payments (persisted in SQLite).
- [ ] README API table documents the new endpoints and payloads.
- [ ] Smoke tests added; `npm test` and `npm run build` pass.

## Hints

- Compute `net` from expenses first, then loop over payments: `net[from] += amount; net[to] -= amount;`. Then run the existing greedy algorithm unchanged.
- Validate overpayment against the **current** balances computed inside the same request (before insert). Wrap validation + insert in a transaction if you want to be extra safe.
- Use `getGroupDetail`'s existing query style; join `users` twice to get `fromName` and `toName`.

## Out of scope

- Payment gateway integration, UPI deep links, or receipts.
- Partial settlement allocation across multiple creditors beyond the validation above (a debtor paying one creditor at a time).
- Multi-currency payments.
