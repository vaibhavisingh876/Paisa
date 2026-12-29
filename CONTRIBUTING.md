# Contributing to Paisa

Thank you for considering a contribution! Paisa is built for **SWOC (Social Winter of Code)** as a real, working personal finance tracker that newcomers and experienced developers can meaningfully improve together.

This guide walks through how to claim an issue, run the project locally, follow repository conventions, and get your pull request merged smoothly.

---

## Code of Conduct

Everyone participating in this project is expected to follow our [Code of Conduct](CODE_OF_CONDUCT.md). Be respectful, patient, and constructive.

---

## Ways to contribute

- **Code** — ship features, fix bugs, tighten mobile layouts, improve accessibility or performance.
- **Documentation** — write `docs/ARCHITECTURE.md`, refine setup instructions, clarify API examples, fix typos.
- **Design** — propose cleaner UI states, icon improvements, or dark-mode palettes (attach screenshots or sketches).
- **Testing** — expand automated API/unit tests, add frontend tests, or verify PRs on desktop and mobile widths.
- **Reviews** — offer thoughtful, actionable feedback on other contributors' pull requests.

---

## SWOC workflow (issue → merged PR)

### 1. Find an issue

Browse the **Issues** tab on GitHub (or preview the starter backlog in [`docs/issues/`](docs/issues/README.md)). Issues use these labels:

| Label | Meaning |
| ----- | ------- |
| `beginner` | Small, well-scoped task — ideal for your first PR |
| `intermediate` | Full-stack feature touching API, schema, and/or UI |
| `advanced` | Larger architectural, testing, DevOps, or security work |
| `good first issue` | Extra-gentle onboarding tasks (subset of `beginner`) |
| `frontend`, `backend`, `documentation`, `testing`, `devops`, `security` | Area of the codebase |
| `SWOC` | Part of the SWOC starter backlog |

Read the issue's **Context**, **Scope**, **Acceptance criteria**, and **Out of scope** carefully before commenting.

### 2. Claim it

- Comment on the issue with a brief plan: *"I'd like to work on this. My approach is …"*
- **Wait to be assigned** before writing code. Issues are assigned first-come, first-served.
- For beginners, work on **one issue at a time** — finish and merge your PR before claiming another.
- If you are blocked or need to step back, comment within **3 days** so the issue can be reassigned.
- Assigned issues with no activity for **7 days** may be unassigned and reopened for others.

> Spotted a bug or have an idea outside the backlog? Open an issue using the **Bug report** or **Feature request** template first, and wait for maintainer approval before implementing it.

### 3. Fork and branch

```bash
# Fork the repository on GitHub, then clone your fork
git clone <url-of-your-fork>
cd paisa

# Add the original repository as "upstream"
git remote add upstream <url-of-the-upstream-repository>

# Always branch from the latest main
git fetch upstream
git checkout -b feat/12-dark-mode upstream/main
```

**Branch naming**

| Type | Pattern | Example |
| ---- | ------- | ------- |
| Feature | `feat/<issue-number>-<short-slug>` | `feat/12-dark-mode` |
| Bug fix | `fix/<issue-number>-<short-slug>` | `fix/18-mobile-overflow` |
| Docs | `docs/<issue-number>-<short-slug>` | `docs/22-architecture-guide` |
| Tests / refactor / chore | `test/…`, `refactor/…`, `chore/…` | `test/29-summary-edge-cases` |

### 4. Set up locally

See [Getting started](README.md#getting-started) in the README for full details. The short version:

```bash
npm run setup     # installs root + server + client dependencies
npm run dev       # starts API on :4000 and React app on :5173
npm run db:reset  # stop the server first; wipes local SQLite data
```

Paisa is **local-first and single-user** — there are no accounts, logins, or seed data. The database starts empty; add your own transactions via the UI when testing manually.

### 5. Make your changes

- Keep your PR strictly scoped to the assigned issue. Unrelated refactors slow down review.
- Follow the [coding guidelines](#coding-guidelines) below.
- Update `README.md`, comments, or docs whenever your change affects setup, endpoints, environment variables, or the schema.
- For UI work, verify both desktop and narrow mobile widths (≥ 360px), and confirm Overview, Transactions, and Budgets remain consistent after edits.

### 6. Commit

Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat(client): add dark theme with saved preference
fix(server): reject invalid calendar dates on transaction patch
docs(readme): document CSV export query parameters
test(api): cover month-boundary cash-flow trend calculation
```

- Use the imperative mood (*"add"*, not *"added"*).
- Reference the issue in the commit body when helpful (`Refs #12`).
- Keep commits focused and readable.

### 7. Open a pull request

Push your branch to your fork and open a PR against `main`. Fill in the PR template:

- **Summary** of what changed and why.
- **`Closes #<issue-number>`** so GitHub links and closes the issue on merge.
- **How you tested it** — commands run, flows checked, edge cases covered.
- **Screenshots or a short recording** for any UI change (before/after is appreciated).
- **Checklist** — all boxes honestly checked.

Feel free to open a **draft PR** early if you want mentor feedback on your approach.

### 8. Review and merge

- A mentor or maintainer will typically review your PR within **2–4 days**.
- GitHub Actions CI must pass (`npm test` and `npm run build` on Node 22 and 24).
- Push updates to the same branch to address feedback, and reply to review comments so reviewers know what changed.
- Approved PRs are **squash-merged** into `main`.

---

## Coding guidelines

### General

- Node.js **22+**, ES modules (`import`/`export`) everywhere, modern JavaScript.
- 2-space indentation, semicolons, single quotes, trailing commas in multi-line structures (see `.editorconfig`).
- Never commit secrets, `.env` files, `node_modules/`, `client/dist/`, or `*.db*` files.
- Do not add new runtime dependencies unless the issue calls for it — discuss first in the issue comments.

### Backend (`server/`)

- **Validate in the service layer** (`server/src/services/`) and throw `HttpError(status, message)` for expected errors. The central error handler in `server/src/app.js` turns them into `{ error }`.
- **Money is always integer paise.** Never parse rupees with `parseFloat` or store floating-point rupee values.
- **Use parameterised SQL** (`?` or named `@param` placeholders). Never interpolate user input into SQL strings.
- **Escape `LIKE` wildcards** when implementing search filters (see `escapeLike` in `server/src/services/transactions.js`).
- **Use SQLite transactions** (`db.transaction(...)`) whenever a single operation writes multiple rows/tables.
- **Keep `createApp(db)` pure and testable** in `server/src/app.js`; process startup belongs only in `server/src/index.js` and `server/src/scripts/`.
- **Keep `server/src/schema.sql` up to date** when adding tables or columns. Remember to keep `server/src/lib/constants.js` and `client/src/constants.js` in sync when changing shared limits or built-in categories.
- **Keep Paisa single-user / no-auth** unless maintainers explicitly approve otherwise in an issue.

### Frontend (`client/`)

- Function components with hooks only.
- Place reusable UI in `src/components/`, routes/views in `src/pages/`, pure helpers in `src/utils/`, and API calls in `src/api.js`.
- **Do not call `fetch` directly inside components** — add methods to `src/api.js` so base URL, error parsing, and JSON handling stay consistent.
- **Format and parse money only via `formatINR`, `rupeesToPaise`, and `paiseToRupeeInput`** (`src/utils/money.js`).
- **Style with the CSS custom properties in `src/styles.css`** (`--bg`, `--surface`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--primary`, `--expense`, `--amber`, etc.) instead of hard-coded hex values so themes stay consistent.
- Keep accessibility intact: associate every input with a `<label>`, give icon-only buttons an `aria-label`, mark decorative icons `aria-hidden="true"`, keep keyboard navigation working, and respect `prefers-reduced-motion`.
- Keep layouts usable down to `360px` wide without horizontal overflow.

### Documentation

- Update `README.md` or inline comments whenever scripts, API contracts, schema, or env vars change.
- Use fenced code blocks with language tags and test documented commands.
- Never document fake demo credentials or pre-filled seed data — Paisa starts empty by design.

---

## Checks before opening a PR

Run both from the repository root:

```bash
npm test       # backend unit and API tests (node --test)
npm run build  # production Vite build into client/dist/
```

Also:

- Start the app with `npm run dev` and manually verify the flows you touched (including empty, error, and narrow mobile states).
- Run `git status` and confirm only intended source/doc files are staged — no `.env`, `*.db*`, `node_modules/`, or `client/dist/`.

---

## Testing guidelines

- Tests live in `server/test/*.test.js` and run via `npm test` (`node --test "test/*.test.js"` in `server/`).
- Reuse `server/test/helpers.js`:
  - `startTestServer(options)` — launches the real Express app on an ephemeral port backed by an `:memory:` SQLite database.
  - `apiFor(baseUrl)` — convenience `get`, `post`, `patch`, `put`, and `del` JSON helpers.
  - `request` and `requestRaw` — low-level helpers (use `requestRaw` for malformed JSON or oversized payloads).
- Unit-test pure logic (date/month helpers, CSV parsers, recurrence math) directly, and test API routes over HTTP to cover status codes, headers, and error messages.
- Include a regression test with every bug fix, and cover both happy paths and `400` / `404` validation paths on new endpoints.
- Keep tests deterministic, fast, and completely independent of `server/data/paisa.db` or network access.

---

## Review guidelines (for maintainers & mentors)

- Aim to respond within **2–4 days**, even if a deeper review needs more time.
- Keep feedback specific, respectful, and educational — explain *why* a change helps.
- Verify: scope matches the issue, validation happens server-side, money uses integer paise, accessibility and mobile layout are intact, tests and docs are updated, and no unrelated files slipped in.
- Merge only when CI is green and approved, using **squash and merge** with a Conventional Commit title.

---

## Reporting bugs & requesting features

- Search open and closed issues first to avoid duplicates.
- Use the **Bug report** template with clear reproduction steps, expected vs. actual behaviour, screenshots/logs, and your Node.js version.
- Use the **Feature request** template with the problem statement, proposed solution, area, and suggested difficulty.
- For **security issues**, please do not open a public issue — contact the maintainers privately through the repository profile.

---

## Recognition

Every merged PR is credited in the repository's commit history. SWOC participants: follow the official SWOC timeline and rules so your merged PRs are counted properly.

Thank you for helping make Paisa better!
