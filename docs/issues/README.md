# Paisa issue backlog (SWOC starter tasks)

This folder contains a curated set of **19 scoped issues** that take the working Paisa starter to a richer personal-finance product. Every issue includes context, current behaviour, a concrete scope, acceptance criteria, hints, and out-of-scope notes — so a contributor can pick it up without guesswork and a mentor can review against clear criteria.

> **Already shipped — not in this backlog:** adding, editing and deleting transactions; category search, filters and URL-synced transaction filters; the monthly overview (income, expenses, net saved, savings rate); the six-month smooth cash-flow spline chart; the concentric spending spiral chart with budget marker; date-grouped transaction rows; the monthly budget with validation and progress states; category icons and colours; the accessible modal (focus trap, Escape, focus restore); the skip link and floating mobile `+` button; toast feedback; loading skeletons, empty states and error cards; reduced-motion support. See the README for the full feature list before proposing “new” work.

## Difficulty map

| Level | Count | Labels | Folder |
| ----- | ----- | ------ | ------ |
| Beginner | 6 | `beginner`, some `good first issue`, `SWOC` | [`beginner/`](beginner/) |
| Intermediate | 6 | `intermediate`, `enhancement`, `SWOC` | [`intermediate/`](intermediate/) |
| Advanced | 7 | `advanced`, `SWOC` | [`advanced/`](advanced/) |

### Beginner — good first contributions

| # | Title | Area | Labels highlight |
| - | ----- | ---- | ---------------- |
| B1 | Add a dark theme with a saved preference | frontend | `good first issue` |
| B2 | Polish phone and tablet edge cases | frontend | |
| B3 | Extend loading, empty and error states to edge cases | frontend | |
| B4 | Speed up transaction entry with keyboard shortcuts | frontend | `good first issue` |
| B5 | Run an accessibility audit and fix what it finds | frontend | |
| B6 | Write `docs/ARCHITECTURE.md` | documentation | `good first issue` |

### Intermediate — full-stack features

| # | Title | Area |
| - | ----- | ---- |
| I1 | Export transactions as CSV | backend, frontend |
| I2 | Paginate the transactions list with a Load more button | backend, frontend |
| I3 | Let users create and manage their own categories | backend, frontend |
| I4 | Add per-category monthly budgets | backend, frontend |
| I5 | Add savings goals with contributions | backend, frontend, new `/goals` page |
| I6 | Add tags to transactions and filter by tag | backend, frontend |

### Advanced — architecture & platform work

| # | Title | Area |
| - | ----- | ---- |
| A1 | Expand the automated test suite and CI pipeline | testing, backend, frontend |
| A2 | Support recurring transactions | backend, frontend |
| A3 | Attach receipt images to transactions | backend, frontend, security |
| A4 | Support multiple currencies with manual exchange rates | backend, frontend |
| A5 | Add JSON backup/restore and CSV import | backend, frontend |
| A6 | Serve the built client from Express and add a Docker setup | devops, backend |
| A7 | Harden the API with security headers, rate limiting and host binding | backend, security |

## Files in this folder

- `beginner/`, `intermediate/`, `advanced/` — one Markdown file per issue (the issue body).
- `manifest.json` — titles, labels, and file paths, plus the label definitions (name, colour, description). This is the source of truth for publishing.
- `README.md` — this index.

## Publishing the backlog to GitHub Issues

The repository ships a small script that creates all labels and opens each issue on GitHub using the [GitHub CLI](https://cli.github.com):

```bash
# one-time setup
gh auth login

# from the repository root, with the repo pushed to GitHub and an origin remote configured
npm run issues:publish -- --dry-run   # preview: prints titles and labels, changes nothing
npm run issues:publish                # creates/updates labels and opens the issues
```

What the script does:

1. Checks that `gh` is installed and authenticated.
2. Creates or updates every label listed in `manifest.json` (`gh label create --force`).
3. Skips issues whose title already exists on the repo (so re-running is safe).
4. Creates each issue from its Markdown file with its labels.

You can also publish manually: open each file, copy its contents into a new GitHub issue, and apply the labels from the manifest. Once issues are live on GitHub, you may keep these drafts in sync or remove this folder in a follow-up PR — the GitHub Issues tab becomes the source of truth for contributors.

## Tips for SWOC maintainers

- **Assignment:** ask contributors to comment first and wait for assignment (see `CONTRIBUTING.md`).
- **One issue → one PR** where possible. Advanced issues (A2 recurring, A3 receipts, A4 multi-currency, A5 import/backup, A6 Docker, A7 hardening) may be split into sub-PRs if the contributor proposes a plan first.
- **Review with the acceptance criteria:** if an issue’s AC is unclear, improve the issue or ask the contributor to propose a plan in the comments before coding.
- **Overlaps to watch:**
  - **Schema-touching features** — I3 custom categories, I4 category budgets, I5 savings goals, I6 tags, A2 recurring, A3 receipts, A4 currencies and A5 backup/restore all edit `server/src/schema.sql` and/or `server/src/app.js`. Assign at most one of these to a newcomer at a time; later PRs rebase and add their tables/columns. A5 backup should include whichever of these tables have already landed.
  - **Transaction surface** — I2 pagination and I1 CSV export both touch `listTransactions` and the Transactions page; A2 adds fields to generated transactions; A4 changes the amount input; B4 adds shortcuts to the same form as A4. Coordinate in the issue comments.
  - **Budgets page** — I4 category budgets and A4 exchange-rate settings both add UI to `client/src/pages/BudgetsPage.jsx`.
  - **Design tokens** — B1 dark mode rewrites colours in `client/src/styles.css`; B2 mobile polish and styling of new pages (I5, A2, A5) should use tokens, so land B1 early or ask later PRs to rebase.
  - **Navigation** — I5 adds a Goals item to the top navigation bar (currently 3 items in `.topnav` in `AppShell.jsx` and `styles.css`). A2/A5 should prefer a section/modal over adding more top-level items.
  - **Server hardening** — A7 touches `app.js` middleware once; A6 changes static serving in the same file; either order works but rebase carefully.
  - **Tests** — A1 expands the suite; every other issue should still add its own tests for new behaviour.
- **Environment assumptions in issues:**
  - There is **no authentication** and no multi-user support anywhere in Paisa. Do not add auth to issues; A7 only hardens the local-first API and documents the threat model.
  - The database starts **completely empty** (no transactions, no budget). “Default categories” in I3 are the only built-in data and are app configuration, not seed data.
  - No new runtime dependencies unless an issue explicitly asks for discussion first. Dev dependencies for tests/lint (A1) are fine with justification.
- **After SWOC:** keep the labels (`beginner`, `intermediate`, `advanced`, `good first issue`) for regular contributors, and add new issues using the templates in `.github/ISSUE_TEMPLATE/`.
