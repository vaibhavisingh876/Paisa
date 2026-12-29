## Summary

Let group members edit an existing expense — title, amount, payer, category, date, notes, and split — and have balances and settlements recalculate automatically.

## Current state

Expenses can only be created (`POST /api/groups/:groupId/expenses`). Once saved, there is no way to fix a typo or change the split without resetting the entire database.

Relevant files:

- Server: `server/src/routes/groups.js`, `server/src/services/groups.js` (`createExpense`, `getExpenseById`)
- Client: `client/src/components/ExpenseModal.jsx`, `client/src/components/ExpenseList.jsx`, `client/src/pages/GroupPage.jsx`, `client/src/api.js`

## What to build

### API

- Add `PATCH /api/expenses/:id` (or `PUT` — pick one and document why; partial updates with `PATCH` are recommended). Register it on a new `server/src/routes/expenses.js` router mounted at `/api/expenses` in `app.js`, or clearly justify another placement.
- Accept the same fields as create, all optional for `PATCH` but validated with the same rules when present: `title`, `amountPaise`, `paidBy`, `category`, `spentOn`, `notes`, `splitMode`, `participantIds` / `splits`.
- Shared logic: refactor validation + split computation out of `createExpense` so create and update cannot drift apart. Rules to keep:
  - payer and participants must be members of the expense's group;
  - equal splits distribute leftover paise deterministically;
  - exact splits must add up to `amountPaise`;
  - changing amount without sending a new split must not silently corrupt balances — decide the behaviour (e.g. require `participantIds`/`splits` whenever `amountPaise` changes, or recompute according to the existing mode) and enforce it with a clear `400` error.
- Perform the expense update and split replacement inside a **single database transaction** (delete old split rows, insert new ones). Return the updated expense in the same shape as `getExpenseById`.
- Return `404` for unknown expense ids, `400` with actionable messages for invalid payloads.

### UI

- Add an "Edit" action to each expense item (`ExpenseList.jsx`) — an icon button or menu item with an accessible label like `Edit Beach shack dinner`.
- Reuse `ExpenseModal` (or extract a shared form) so it supports both "Add" and "Edit" modes: pre-fill every field, including the correct split mode, checked participants / exact amounts, and show "Save changes" instead of "Add expense".
- After a successful update, close the modal and refresh the group so balances and settle-up suggestions update.
- Keep validation feedback (client + server) as clear as it is today.

### Tests (recommended, even though the smoke suite is small)

Add smoke tests to `server/test/` for: successful edit (amount and split change reflected in `GET /api/groups/:id` balances), editing a split to an invalid total (400), and unknown expense id (404).

## Acceptance criteria

- [ ] `PATCH /api/expenses/:id` updates an expense and replaces its splits atomically; nothing is half-updated if validation fails.
- [ ] Editing title, amount, payer, category, date, notes, equal split, and exact split all work from the UI.
- [ ] Validation errors return `400` with helpful messages and leave the database unchanged.
- [ ] Balances and settle-up suggestions on the group page update after an edit, and `GET /api/groups/:id` returns the new expense details.
- [ ] Unknown expense ids return `404`.
- [ ] Edit button is keyboard accessible and has an accessible name that includes the expense title.
- [ ] `npm test` and `npm run build` pass.

## Hints

- You can reuse `getExpenseById` to load the current expense for pre-filling the form client-side (the group detail response already includes all fields).
- When editing exact splits, remember the expense may belong to a participant whose amount is currently zero — zero-amount split rows are dropped on save, so pre-fill only splits returned by the API.
- Watch out for the same double-submit/disabled states already handled in the create flow.

## Out of scope

- Edit history / audit logs (separate concern).
- Deleting an expense (separate intermediate issue).
- Changing which members belong to the group.
