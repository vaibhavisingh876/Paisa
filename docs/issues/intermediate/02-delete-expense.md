## Summary

Allow an expense to be deleted after an explicit confirmation, recalculating balances and settlements.

## Current state

There is no delete endpoint or UI. Expenses added by mistake can only be removed by resetting the whole database with `npm run seed`.

The database is ready for it: `expense_splits.expense_id` has `ON DELETE CASCADE` and `PRAGMA foreign_keys = ON` is enabled in `db.js`.

## What to build

### API

- Add `DELETE /api/expenses/:id` (e.g. in a new `server/src/routes/expenses.js` router mounted at `/api/expenses`, or alongside other expense routes — keep the structure clean and explain your choice).
- Return `204 No Content` on success, `404` with `{ "error": "Expense not found." }` when the id does not exist (including non-numeric ids).
- Deleting the `expenses` row must also remove its `expense_splits` rows. Verify that the cascade actually happens (foreign keys are per-connection in SQLite, so test through the real app, not just a raw connection).
- Add a smoke test: create a group + expense, delete it, confirm `GET /api/groups/:id` no longer lists it and balances return to zero; deleting again returns 404.

### UI

- Add a "Delete" action to each expense in `ExpenseList.jsx` (icon button or a small actions area near Edit if that exists), with an accessible name that includes the expense title.
- Show a **confirmation dialog** before deleting. Do not use `window.confirm` — build a small reusable confirmation modal (or reuse `Modal.jsx`) showing the expense title and amount (e.g. *"Delete 'Beach shack dinner' (₹2,400)? This will update everyone's balances and cannot be undone."*). Provide "Cancel" and a clearly styled destructive "Delete expense" button; default focus should be on Cancel for safety; Escape closes without deleting.
- While the request is in flight, disable the buttons and show a busy label ("Deleting…"). On failure, show the server error inside the dialog (or as a banner) and keep the expense visible.
- After success, close the dialog and refresh the group so balances and settle-up suggestions recalculate.

## Acceptance criteria

- [ ] `DELETE /api/expenses/:id` returns `204` and removes the expense plus its split rows; `404` for unknown or malformed ids.
- [ ] A confirmation dialog appears before any deletion; cancelling or pressing Escape leaves the expense untouched.
- [ ] Confirming deletes the expense, closes the dialog, and the expense list, balances, total spend, and settle-up suggestions update immediately.
- [ ] Deleting the last expense in a group leaves the group present with its empty state and everyone "Settled up".
- [ ] Failed deletes show a clear error and keep the expense in the list.
- [ ] Keyboard-only users can open, cancel, and confirm the dialog; focus behaves sensibly.
- [ ] New server smoke test(s) cover delete success, cascade, and 404; `npm test` and `npm run build` pass.

## Hints

- With `ON DELETE CASCADE` in `schema.sql`, a single `DELETE FROM expenses WHERE id = ?` is enough; check `info.changes` to detect a missing row.
- If you also implement editing (separate issue), keep the action buttons tidy on mobile — e.g. a compact menu or small icon buttons in the expense row.
- Consider whether the confirmation should mention the number of people affected; not required.

## Out of scope

- Undo/soft delete or an audit trail.
- Bulk delete / multi-select.
- Deleting groups.
