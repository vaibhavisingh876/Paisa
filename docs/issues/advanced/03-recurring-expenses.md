## Summary

Support recurring expenses — weekly or monthly — such as rent, subscriptions, or milk deliveries — so they are generated automatically on schedule without duplicates.

## Current state

Every expense is a one-off row in `expenses`. There are no templates, no scheduler, and no notion of "repeat this expense". The seed data already has examples people would want to automate: "December rent" (monthly), "Streaming subscriptions" (monthly), "Wi-Fi broadband" (monthly).

## What to build

### Data model (`server/src/schema.sql`)

Design and document a recurrence model, e.g.:

- `recurring_expenses` (template): `id`, `group_id` (FK cascade), `title`, `amount_paise`, `paid_by`, `category`, `notes`, a **split configuration** (store the mode and participant weights/amounts as JSON text, or normalise into child rows — justify your choice), `frequency` (`'weekly' | 'monthly'`), `start_date`, `end_date` (nullable), `next_run_on`, `active` (0/1), `created_at`.
- Link generated expenses back to their template: `expenses.recurring_expense_id` (nullable FK) plus a `UNIQUE (recurring_expense_id, spent_on)` constraint (or equivalent occurrence key) so the same occurrence can **never** be generated twice.
- Use the same paise/CHECK/FK style as existing tables.

### Generation logic (the heart of the issue)

- Implement lazy **materialization**: whenever due occurrences exist (`next_run_on <= today` and template is active), generate them in a transaction, then advance `next_run_on`. Call it from a shared service used by group detail/list endpoints (and/or a `npm run recurring:run` script) — no background daemon is required.
- Rules:
  - `start_date` in the past: generate each missed occurrence up to today (bounded, e.g. max 60 back-fill occurrences per template).
  - Weekly: every 7 days from `start_date`.
  - Monthly: same day-of-month each month; **clamp to the last day** when the month is shorter (Jan 31 → Feb 28/29 → Mar 31) and document the behaviour.
  - Respect `end_date` (inclusive: no occurrences after it).
  - Paused (`active = 0`): generate nothing until resumed; on resume, do **not** retroactively generate paused periods if you define `next_run_on` accordingly (document your choice).
  - Generated expenses use the template's splits as configured; if the split is exact amounts, the sum must still equal the amount (validate on template create/update).
  - All date arithmetic must use calendar dates (`YYYY-MM-DD`) without UTC/timezone drift.
- Idempotency: calling materialization twice in a row must create nothing the second time; the unique constraint is a safety net, not the primary mechanism.

### API

- `POST /api/groups/:id/recurring-expenses` — create a series. Body mirrors create-expense fields (`title`, `amountPaise`, `paidBy`, `category`, `notes?`, split config) plus `frequency`, `startDate` (default today), `endDate?` (nullable). Validate everything with the same rules as `createExpense` and return `201` with the template. If `startDate <= today`, materialize immediately so the first occurrence exists.
- `GET /api/groups/:id/recurring-expenses` — list templates for the group (or include `recurringExpenses` in group detail).
- `PATCH /api/recurring-expenses/:id` — pause/resume (`{ active: false/true }`) and optionally edit title/amount/notes/endDate for **future** occurrences; advance/reset `next_run_on` appropriately and document what edits do to already-generated expenses (they should stay untouched).
- `DELETE /api/recurring-expenses/:id` — stop the series. Already-generated expenses **remain** (they were real expenses); decide whether to keep or null the link and document it.
- `GET /api/groups/:id` must include any newly generated expenses and accurate balances; expense objects should expose their template link (e.g. `recurringExpenseId`) so the UI can badge them.
- All endpoints validate group/template existence (`404`) and member ownership (reuse existing validation style).

### UI

- **Create:** in `ExpenseModal.jsx`, add a "Repeat this expense" section: toggle + frequency select (Weekly / Monthly) + optional end date (and start date defaulting to today). Keep it compact and accessible; hide/disable conflicting options sensibly.
- **Manage:** a "Recurring" section or modal on the group page listing templates (title, amount, frequency, next date, active/paused) with Pause/Resume and Delete (confirmation) actions. Show an empty state when there are none.
- **Badge:** expenses generated from a template show a small "Recurring" indicator (with an accessible label/title) in the expense list. They behave like normal expenses otherwise (expandable splits, etc.).
- Refresh group state after creating/pausing/deleting a series. Keep mobile layout clean.

### Tests & docs

Add thorough tests (pure date-step helpers + API flows):
- weekly progression across month boundaries; monthly month-end clamping (e.g. Jan 31 → Feb 28 → Mar 31) including leap years;
- materialization is idempotent (second call creates zero rows);
- back-fill from a past `start_date` generates exactly the due occurrences; `end_date` stops generation;
- paused templates generate nothing; resuming continues forward without duplicates;
- API validation errors mirror create-expense errors; invalid frequency/date ranges rejected;
- deleting a template keeps generated expenses.

Document the feature and endpoints in `README.md`, and note the lazy-materialization design + date semantics.

## Acceptance criteria

- [ ] Weekly and monthly series can be created from the UI and API; the first occurrence appears immediately when due.
- [ ] Due occurrences are generated automatically on group access/list with correct `spent_on` dates and splits; balances include them.
- [ ] Repeated requests/restarts never create duplicate occurrences (verified by test).
- [ ] Monthly month-end clamping and leap years are handled and tested; `end_date` stops generation; paused series do not generate.
- [ ] Templates can be listed, paused/resumed, edited (future occurrences), and deleted with confirmation; generated expenses remain after stopping a series and show a "Recurring" badge.
- [ ] All new endpoints validate inputs and return proper `400/404` responses; tests cover the listed scenarios; `npm test` and `npm run build` pass.
- [ ] README documents the recurrence model, date rules, endpoints, and behaviour of edits/deletes.

## Hints

- Keep date logic in a pure module (e.g. `server/src/lib/recurrence.js`) exporting `nextOccurrence(date, frequency)` / `occurrencesDue(template, today)` so it can be unit-tested without the DB.
- Represent dates as `YYYY-MM-DD` strings and do arithmetic with `Date.UTC` to avoid DST/timezone bugs; format back to strings.
- For split configs, remember exact splits must sum to the amount; re-validate if amount is edited.
- If group detail materializes expenses on every `GET`, make sure the response reflects the newly inserted rows (materialize before reading expenses).

## Out of scope

- Background cron/worker processes, job queues, or timezones per user (document that "today" is the server's local date).
- Bi-weekly, yearly, custom RRULE expressions, or "every 2nd Wednesday" rules.
- Editing a single generated occurrence vs. the whole series beyond the simple rule above (editing an expense edits only that instance).
- Notifications/reminders for upcoming recurring expenses.
