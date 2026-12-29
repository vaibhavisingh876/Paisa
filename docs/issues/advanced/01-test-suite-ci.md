# Expand the automated test suite and CI pipeline

**Area:** testing · **Difficulty:** advanced

## Context

The server has a solid starting suite: 21 tests across `server/test/transactions.test.js`, `summary.test.js` and `app.test.js`, run with Node’s built-in test runner against the real Express app and an in-memory SQLite database (`server/test/helpers.js`). CI (`.github/workflows/ci.yml`) installs root, server and client dependencies, runs `npm test` and `npm run build` on Node 22 and 24. What is missing is the **rest of the safety net**: there are no client tests, no end-to-end smoke test, no coverage visibility, no lint check, and nobody has systematically audited which server branches are still untested.

## Current behaviour

- `npm test` runs `node --test "test/*.test.js"` inside `server/`.
- `client/` has no test script and no testing dependencies. Its testable logic includes `utils/money.js` (`formatINR`, `rupeesToPaise`, `paiseToRupeeInput`), `utils/format.js` (month/date helpers) and components such as `TransactionModal`, `BudgetsPage` and `Modal` (focus trap, Escape handling).
- CI runs two jobs’ worth of steps in one matrix (`test-and-build`, Node 22.x/24.x), has no `npm run lint`, no client tests, no browser/E2E run and does not upload any artifact.
- `.github/pull_request_template.md` and `CONTRIBUTING.md` list `npm test` and `npm run build` as the required local checks.

## Scope

### 1. Server test depth
- Run `node --test --experimental-test-coverage` (or equivalent) and review the report. Fill meaningful gaps: e.g. malformed JSON / oversized body (`413`), unknown `/api/*` route, non-numeric transaction id (`404`), PATCH changing `type` without a compatible category, PATCH with `category: null`, notes length limits, `q` wildcard escaping (`100%`, `_`), search length limit, `month` validation on list and summary, budget clear/`null`/non-integer/negative/over-limit values, six-month trend with gaps, category breakdown ordering ties, `GET /api/meta` and `/api/health` shapes.
- Keep tests deterministic and independent; no real network or file database.

### 2. Client tests
- Add a test runner for the client. Prefer the lightest option that works with Vite 8 + React 19 (for example Vitest + `@testing-library/react` + `jsdom`/`happy-dom`, or Node’s test runner where possible). Any new packages must be **devDependencies** in `client/package.json` and justified in the PR — no new runtime dependencies.
- Cover: `utils/money.js` and `utils/format.js` (pure functions, edge cases like 0 paise, 1 paise, max amount, invalid inputs), `TransactionModal` validation and error focus, `Modal` focus trap/Escape/focus restore, `BudgetsPage` status thresholds (ok/warning/over) and the `api.js` error mapping (network failure → status 0 message).
- Add an `npm run test:client` script at the root and wire it into CI.

### 3. End-to-end smoke test
- Add a Playwright (or equivalent) smoke script that boots the API against a temporary database (`DB_FILE` pointing to a temp file, ephemeral port) and the client dev server or a preview build, then runs: empty Overview → add expense → add income → see stats update → edit → delete → set a budget → see budget banner → reload and confirm persistence. Clean up the temp database afterwards.
- Keep the E2E suite tiny (one happy-path spec plus one validation spec); it runs in CI on pull requests.

### 4. CI pipeline polish
- Add linting (ESLint flat config for `client/` and `server/`, or at minimum a lint script that passes today’s code) and a CI step for it.
- Run coverage, and either enforce a modest threshold or publish the summary as a job summary / artifact.
- Upload the `client/dist` build artifact; cache Playwright browsers if E2E runs there. Keep total CI time reasonable.
- Document all new scripts in `README.md`’s script table and in `CONTRIBUTING.md`’s “Checks before you open a PR”.

## Acceptance criteria

- [ ] `npm test` still passes and covers the additional server edge cases listed above.
- [ ] `npm run test:client` exists, passes locally and in CI, and tests real behaviour (not snapshots only).
- [ ] `npm run test:e2e` (or similarly named) boots the stack on a temp DB and passes reproducibly; it never touches `server/data/paisa.db`.
- [ ] `npm run lint` exists and passes.
- [ ] CI runs lint, server tests, client tests, E2E smoke and the production build on Node 22.x and 24.x, with sane caching and an uploaded build artifact.
- [ ] No new runtime dependencies; new devDependencies are explained in the PR.
- [ ] README and CONTRIBUTING list the new commands. `npm run setup` still installs everything needed.

## Hints

- For the E2E runner, Playwright can reuse the system Chromium if configured, or install its own; if downloading browsers is too heavy for CI, mark the job as a separate, non-blocking step initially and say so in the PR.
- Client tests that render components need `fetch` mocked (`vi.stubGlobal` or similar); `client/src/api.js` is the only place that calls `fetch`, so mocking it keeps tests focused.
- Keep each test file independent — `server/test/helpers.js` already gives you a fresh in-memory DB per `startTestServer()` call.

## Out of scope

- Changing application behaviour or fixing bugs found while writing tests (open separate issues, link them).
- Contract tests against external services.
- Visual regression testing.
