## Summary

Build a comprehensive automated test suite across the backend math/API and key frontend flows, wire it into `npm test` and GitHub Actions CI, and measure coverage.

## Current state

- `server/test/api.smoke.test.js` has **three** smoke tests (health, seeded groups list, group validation).
- The frontend has **no tests** at all.
- CI (`.github/workflows/ci.yml`) installs dependencies, runs `npm test`, and builds the frontend on Node 22 and 24.
- Many critical behaviours are untested: equal-split remainder distribution, exact-split validation, balance/settlement maths, group/expense validation errors, money utilities, and form validation.

## What to build

### 1. Backend unit + integration tests (`server/test/`, `node --test`)

- **Pure math units** (`expenseMath.js`, `balances.js`):
  - equal splits: divides evenly; remainder paise distributed one each to earliest participants; sum always equals total; single participant; empty input.
  - balances: payers vs. shares produce correct `netPaise`; sum of all net balances is always zero; member with no expenses nets zero.
  - settlements: greedy pairing is correct for multiple creditors/debtors; at most `n − 1` transfers; everyone ends at zero after applying transfers; no transfers when all settled.
- **API integration tests** using a shared helper (e.g. `server/test/helpers.js`) that spins up `createApp(openDb({ file: ':memory:' }))` on an ephemeral port and provides small `request()` helpers:
  - groups: list shape, create success (201, detail shape), missing/blank name, too-long name/description, fewer than two members, duplicate member ids, unknown member id, invalid types, `GET /groups/:id` 404/malformed id.
  - expenses: equal split success (share sum, IDs); exact split success; exact mismatch 400 with rupee message; zero/negative/non-integer/too-large amount; payer not a member; participants not members; duplicate split user; zero shares dropped; invalid category/date/notes length; bad `splitMode`; unknown group 404.
  - error handling: malformed JSON → 400, unknown `/api/*` route → 404 JSON, oversized body → 413.
- Keep tests deterministic and isolated (fresh in-memory DB per test file or per test; never touch `server/data/splitease.db`).

### 2. Frontend tests (Vitest + React Testing Library + jsdom)

- Add dev dependencies and config (`client/vite.config.js` `test` block or `vitest.config.js`), setup file with `@testing-library/jest-dom`, and a `test` script (`vitest run`) in `client/package.json`.
- **Unit tests** for `client/src/utils/money.js` (`formatINR` including Indian grouping and paise, negative, zero; `rupeesToPaise` edge cases like `"99.5"`, `"12.345"`, `"abc"`, `""`; `paiseToRupeeInput`; `splitEqually`) and `format.js` (`initials`, `formatDate`).
- **Component tests** (mock `api.js` with `vi.mock`):
  - `ExpenseModal`: submitting empty shows title/amount errors; switching to exact mode prefills and shows allocated status; mismatched exact amounts block submit and show the error; valid equal submit calls `api.createExpense` with the right payload (paise integer, `splitMode`, `participantIds`).
  - `GroupCard` renders name, totals, counts, and links to `/groups/:id`.
  - `BalancesPanel` / `SettleUpPanel`: positive/negative/settled labels and amounts, empty-settlement state.
  - A light `DashboardPage` test: renders loaded groups and the empty state (mock `api.getGroups`/`api.getUsers`).
- Keep tests behaviour-focused (roles/labels/text), not tied to CSS classes.

### 3. Root scripts & CI

- Make root `npm test` run **both** suites sequentially: server tests + client tests (e.g. `"test": "npm --prefix server test && npm --prefix client test"`).
- Enable coverage reporting:
  - Server: Node's built-in coverage (`node --test --experimental-test-coverage`) — verify the exact flags on the minimum supported Node version (22.x) and document; at minimum print a coverage table.
  - Client: `vitest run --coverage` with `@vitest/coverage-v8`.
- Update `.github/workflows/ci.yml` so the existing matrix job runs both suites and builds the frontend (and optionally uploads coverage artifacts). Keep total CI time reasonable (under ~5 minutes per Node version).
- Optionally add a coverage threshold (e.g. lines ≥ 70–80% on `server/src/lib` and `server/src/services`) — only if it is stable and not flaky.

### 4. Documentation

- Add a short "Testing" section to `README.md` (and mention in `CONTRIBUTING.md`): how to run all tests, server-only, client-only, watch mode, and what is covered. Note known gaps (E2E, auth flows if not merged yet) as follow-ups rather than hiding them.

## Acceptance criteria

- [ ] At least ~25 meaningful backend tests covering math units and API success/validation paths listed above.
- [ ] At least ~10 meaningful frontend tests covering money utils and the key components/flows listed above.
- [ ] Root `npm test` runs both suites and exits non-zero on any failure.
- [ ] No test depends on another test's state, on real network access, or on the local demo database file.
- [ ] CI passes on Node 22 and 24 and includes both suites; coverage output is produced.
- [ ] Tests run reasonably fast (aim for well under 2 minutes locally).
- [ ] README/CONTRIBUTING document how to run and write tests.

## Hints

- `node --test` discovers `**/*.test.js` automatically; keep helper files named `helpers.js` so they are not treated as tests.
- For cookie handling, pass headers returned by one request into the next if auth is merged; otherwise plain JSON fetches suffice.
- In React tests, `userEvent` + `findByRole` is usually more robust than `fireEvent` + `getByText`.
- Prefer assertions on observable behaviour and payloads over implementation details so refactors don't break tests.
- If you add `jsonwebtoken`-style auth later, existing tests should keep passing — design helpers accordingly.

## Out of scope

- End-to-end browser tests with Playwright/Cypress (mention as a possible future issue).
- Visual regression snapshots, load/performance testing, mutation testing.
- Refactoring application behaviour purely to raise coverage numbers.
