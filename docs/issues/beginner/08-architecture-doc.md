## Summary

Write a contributor-friendly architecture guide at `docs/ARCHITECTURE.md` that explains how SplitEase is put together and how a request flows through it end to end.

## Current state

The README has a short "How it works" section, but newcomers still have to read many files to understand the full picture: how React talks to Express, how the database is seeded, how splits are validated, and how balances and settlements are calculated.

## What to build

Create **`docs/ARCHITECTURE.md`** covering:

1. **Bird's-eye view** — a short intro and a diagram (Mermaid or ASCII) showing Browser (React + Vite, port 5173) → `/api` proxy → Express API (port 4000) → SQLite file (`server/data/splitease.db`), plus the seed/reset flow.
2. **Folder map** — what lives where in `client/` and `server/` and *why* (routes vs. services vs. lib; pages vs. components vs. utils). Keep it practical: "where do I add a new API endpoint?" / "where do I add a new page?"
3. **Data model** — entity diagram (Mermaid `erDiagram`) for `users`, `groups`, `group_members`, `expenses`, `expense_splits`, with cardinalities and the important constraints (`UNIQUE (expense_id, user_id)`, `CHECK (amount_paise > 0)`, `ON DELETE CASCADE`).
4. **Request lifecycle** — trace two concrete examples end to end, listing every file touched:
   - `POST /api/groups/:id/expenses` with an exact split: `ExpenseModal` → `api.createExpense` → `routes/groups.js` → `services/groups.js#createExpense` (validation, transaction) → response → `GroupPage` refetch → updated balances/settlements.
   - `GET /api/groups/:id`: how `getGroupDetail` assembles members, expenses, splits, balances, and settlements.
5. **Money & rounding** — why amounts are integer paise, how the client converts rupees ↔ paise (`utils/money.js`), and how equal splits distribute leftover paise (with a worked example like ₹100 among 3).
6. **Balances & settle-up maths** — the `net = paid − owed` formula, a small worked example (you can derive one from the "Goa Trip 2026" demo group), why the sum of all net balances is always zero, and how the greedy settlement algorithm works and its `N − 1` bound. Explain why greedy is not guaranteed to be the absolute minimum number of transfers, and mention that as a possible future improvement.
7. **Testing & automation** — what the existing smoke tests cover, how to run them, what CI does, and where the gaps are (link to the issues docs instead of duplicating them).
8. **Seed data lifecycle** — automatic seeding on empty DB (`db.js` → `seed.js`), `npm run seed` (`scripts/reset-db.js`), and the warning that schema changes require a reset during development.

Link to the new file from the README's "How it works" section (one line) so contributors can find it.

## Acceptance criteria

- [ ] `docs/ARCHITECTURE.md` exists and covers all eight sections above.
- [ ] All diagrams render on GitHub (Mermaid code fences) or are readable ASCII.
- [ ] Every file path, function name, and command mentioned is accurate against the current codebase.
- [ ] The worked examples are mathematically correct (verify with the running app / API).
- [ ] A newcomer can answer "Where do I add a new endpoint?", "Where do I add a new page?", and "Why is my balance ₹X?" using only the doc.
- [ ] README links to `docs/ARCHITECTURE.md`.

## Hints

- Run `npm run dev` and use the browser Network tab while adding an expense to see the real request/response.
- Read `server/src/lib/balances.js` and `server/src/services/groups.js` carefully before describing them.
- Mermaid live editor (mermaid.live) is handy for checking diagrams before committing.
- Keep it concise and skimmable — headings, short paragraphs, bullet lists, and diagrams over walls of text. Roughly 250–450 lines is a good target.

## Out of scope

- Changing application code (unless you find a real doc-blocking bug — report it separately).
- Writing user-facing product documentation for end users.
