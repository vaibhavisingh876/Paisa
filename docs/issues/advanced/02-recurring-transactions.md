# Support recurring transactions

**Area:** backend + frontend · **Difficulty:** advanced

## Context

Most of a monthly budget is predictable: rent, salary, subscriptions, EMIs, milk delivery. Today every one of them has to be typed in by hand each month. A recurring-transaction feature lets the user define a template (“Rent, ₹18,000, expense, Rent category, every month on the 3rd”) and have Paisa create the real transaction when it is due — while keeping the generated entries ordinary transactions that can still be edited or deleted.

## Current behaviour

- Transactions exist only when created via `POST /api/transactions`. The `transactions` table has no link to a rule or series.
- `GET /api/summary` computes month totals, category breakdown and a six-month trend from `transactions` on every request.
- There is no scheduler or background job; the API is a single Express process around one SQLite database.
- The frontend has no notion of upcoming or scheduled entries.

## Scope

### Data model
- `recurring_rules`: `id`, `type`, `title`, `amount_paise`, `category`, `notes`, `frequency` (`weekly` | `monthly`, optionally `yearly`), `interval` (default 1), `start_on` (first occurrence date), `end_on` (nullable), `next_on` (next due date), `day_of_month` (for monthly), `active` (0/1), `created_at`, `updated_at`.
- Link generated rows: add nullable `recurring_rule_id REFERENCES recurring_rules(id) ON DELETE SET NULL` (or `ON DELETE CASCADE` if deleting a rule should delete its history — don’t; keep history) plus `occurrence_on` and a **unique index** on `(recurring_rule_id, occurrence_on)` so the same occurrence can never be posted twice.

### Scheduling semantics (decide and document)
- Occurrences are generated **lazily on API access** (e.g. when listing transactions, fetching summary/budget, or calling a dedicated `POST /api/recurring/run` that the client also calls on load). No cron or background daemon.
- Catch-up: when the server is opened after being offline, every missed occurrence from `next_on` up to today is created once, in a single SQLite transaction.
- Month-end rule: a monthly rule on day 31 should fire on 30 April, 28/29 February, and not drift to the 1st; define whether the anchor stays 31. Weekly rules advance by 7 × interval days.
- Respect `end_on`; pause/resume via `active`; editing a rule applies to **future** occurrences only (past generated transactions stay untouched). Deleting a rule stops future generation and keeps existing transactions (`recurring_rule_id` becomes null or the rule is soft-deleted — choose one).

### API
- `GET /api/recurring` → rules with computed next dates (and optional `?upcoming=true` preview of the next 3 occurrences).
- `POST /api/recurring` → create; validates type/category/title/amount/date/frequency with the same messages and limits as transactions.
- `PATCH /api/recurring/:id` → edit or pause/resume (`active`).
- `DELETE /api/recurring/:id` → 204, stops future occurrences.
- All list/summary endpoints must return consistent data whether or not the client explicitly calls the run endpoint first; if a generated transaction is deleted by the user, it should not silently reappear for the same date (the unique index prevents that if you only insert when missing).

### Frontend
- Adding a transaction modal gets a secondary action / toggle: “Repeat this” → weekly/monthly, starts on the chosen date, optional end date. Or a separate **Recurring** section — pick the lighter UX and justify it.
- The **Transactions** page shows a small repeat icon / “Recurring” chip on generated rows and lets the user edit/delete the single occurrence as usual.
- A way to see and manage rules: list with next date, amount, category, active/paused toggle, edit and delete (confirm). A dedicated route or a tab/section on Transactions is fine; keep navigation uncluttered.
- After an occurrence is generated, the Overview stats, budget banner, category breakdown and trend reflect it automatically.
- Empty / loading / error states and mobile layout follow the existing patterns.

## Acceptance criteria

- [ ] A monthly rule starting on 31 Jan generates 31 Jan, 28/29 Feb, 31 Mar … with no drift and no duplicates, even if the run endpoint is called repeatedly or concurrently.
- [ ] Catch-up after a gap creates each missed occurrence exactly once, in date order, within one DB transaction.
- [ ] Weekly rules advance correctly by interval; `end_on` stops generation; pausing stops new entries; resuming continues from the next due date without back-filling the paused period (unless you document catch-up explicitly).
- [ ] Editing a rule never rewrites already-generated transactions; deleting a rule keeps history.
- [ ] Server tests cover month-end/leap-year, weekly intervals, catch-up, idempotency (double run), pause/resume, end date, edit/delete and invalid inputs.
- [ ] UI lets a user create, pause, edit and delete rules and shows generated entries clearly on desktop and mobile.
- [ ] README documents the schema, endpoints and scheduling rules; existing tests still pass; `npm test` and `npm run build` pass.

## Hints

- Put date maths (advance a date by frequency/interval, clamp to month end) in a pure helper module in `server/src/lib/` and unit-test it heavily — this is where the bugs hide.
- Use `db.transaction(...)` around catch-up. SQLite is single-writer, so the unique index plus a transaction is enough for idempotency.
- `INSERT OR IGNORE` on the unique `(recurring_rule_id, occurrence_on)` index is a simple guard.
- Do not add a scheduler process or new runtime dependencies.

## Out of scope

- Auto-posting from bank feeds or reminders/notifications.
- Transfers between accounts (there are no accounts).
- Complex RRULE support (every 2nd Tuesday of the month, etc.) — keep to the frequencies listed.
