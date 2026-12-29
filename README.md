# Paisa

**Track every rupee, calmly.** Paisa is a full-stack, local-first personal finance tracker for recording income and expenses, monitoring monthly cash flow, and keeping spending aligned with a monthly budget.

There is **no demo data, no fake accounts, and no cloud lock-in**: your entries live in a local SQLite file on your machine, and the app starts completely empty so you can use it for your own finances from day one. This repository is maintained as an **open-source project for SWOC (Social Winter of Code)** with a curated backlog of 19 scoped issues across **beginner, intermediate, and advanced** levels — see [`docs/issues/`](docs/issues/README.md).

[![License: MIT](https://img.shields.io/badge/license-MIT-00a9b5.svg)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-00a9b5.svg)](https://nodejs.org)
[![SWOC friendly](https://img.shields.io/badge/SWOC-contributor%20friendly-ef6c68.svg)](CONTRIBUTING.md)

---

## What works today

- **Monthly overview & spline cash flow** — midnight navy top stage with animated income/expense/net counters, month switcher (`?month=YYYY-MM`), and an interactive six-month dual-wave cash-flow spline chart (plum income wave + teal expenses curve with hover tooltip).
- **Interactive spending spiral (Reports)** — concentric rounded-cap SVG radial chart showing top spending categories against your 12 o'clock budget benchmark dot, paired with dynamic hover-linked progress bars and smooth numeric interpolation.
- **Date-grouped transactions** — clean hairline-separated rows grouped by date, with inline edit/delete controls and explicit `+` / `−` rupee formatting.
- **Monthly budget tracking** — set, update, or remove a monthly spending limit with clear status states (*On track*, *Close to the limit* at ≥ 80%, and *Over budget*), shown on both the Overview strip and the Budgets page.
- **Full transaction management** — add, edit, and delete income and expense entries with title, amount (₹), category, date, and optional notes.
- **Search and filters** — filter transactions by month, type (`All entries` / `Expenses` / `Income` pill rail), category, and literal free-text search across titles, notes, and categories — all synced to URL query parameters.
- **Money-safe arithmetic** — every amount is stored and calculated as integer **paise** (`₹1 = 100 paise`), never floating-point rupees.
- **Validation and error handling** — specific, actionable error messages on both client and server, with toast notifications and inline form states.
- **Accessible, responsive foundation** — keyboard-accessible modal with focus trapping and Escape handling, skip link, reduced-motion support, loading skeletons, empty/error states, and a floating coral `+` action button on mobile.

> Paisa is an active product, not a throwaway prototype. Dark mode, CSV export, pagination, custom categories, per-category budgets, savings goals, tags, recurring transactions, receipt uploads, multi-currency, backup/restore, Docker packaging, and API hardening are all scoped in the issue backlog for contributors to build.

## Tech stack

| Layer    | Technology                                                                 |
| -------- | -------------------------------------------------------------------------- |
| Frontend | React 19, Vite 8, React Router 7, plain CSS with custom-property tokens    |
| Backend  | Node.js, Express 4                                                         |
| Database | SQLite via `better-sqlite3` (WAL mode, no separate database server needed) |
| Testing  | Node's built-in test runner (`node --test`) + `fetch`                      |
| Tooling  | npm scripts, `concurrently`, GitHub Actions CI                             |

## Prerequisites

- **Node.js 22 or newer** — check with `node -v` (`.nvmrc` is set to `22`; Node 24 is also verified in CI).
- **npm 10+** — ships with Node.js.
- **Git** — to fork and clone the repository.
- No external database installation is required; SQLite creates a local file automatically on first start.

## Getting started

```bash
# 1. Clone the repository (or your fork) and enter the project folder
git clone <repository-url> paisa
cd paisa

# 2. Install dependencies for the root, API, and web app
npm run setup

# 3. Start the API and React app together
npm run dev
```

Open **http://localhost:5173** in your browser. The database starts empty — click **Add transaction** to record your first income or expense, or visit **Budgets** to set a monthly spending limit.

| Service          | URL                              |
| ---------------- | -------------------------------- |
| React app (Vite) | http://localhost:5173            |
| API              | http://localhost:4000/api        |
| API health check | http://localhost:4000/api/health |

> On first run, the server creates `server/data/paisa.db` from `server/src/schema.sql`. It contains no seed data and is git-ignored.

### Reset local data

Stop the dev server first (SQLite keeps the file locked while the API is running), then run:

```bash
npm run db:reset
```

This removes the SQLite database file (and its `-wal` / `-shm` / `-journal` files). The next `npm run dev` creates a fresh, empty database.

### Run the apps separately (optional)

```bash
# Terminal 1 — API only (restarts automatically on file changes)
npm run dev:server

# Terminal 2 — React app only
npm run dev:client
```

### Environment variables

Everything works with zero configuration. To customise values, copy the example files and edit them:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

| Variable        | Where         | Default                  | Purpose                                                     |
| --------------- | ------------- | ------------------------ | ----------------------------------------------------------- |
| `PORT`          | `server/.env` | `4000`                   | Port the Express API listens on                             |
| `DB_FILE`       | `server/.env` | `data/paisa.db`          | SQLite path, resolved from `server/` (or an absolute path)  |
| `CLIENT_ORIGIN` | `server/.env` | `http://localhost:5173`  | Origin allowed by CORS during development                   |
| `VITE_API_URL`  | `client/.env` | `/api` (proxied by Vite) | API base URL used by the browser when not using Vite proxy  |

> If you change `PORT`, update the `/api` proxy target in `client/vite.config.js` to match.

## Root scripts

| Command                  | What it does                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `npm run setup`          | Installs dependencies in the root, `server/`, and `client/`                               |
| `npm run dev`            | Runs the Express API and Vite dev server together                                         |
| `npm run dev:server`     | Runs only the API with `node --watch`                                                     |
| `npm run dev:client`     | Runs only the Vite dev server                                                             |
| `npm test`               | Runs the backend unit and API test suite (`node --test`)                                  |
| `npm run build`          | Builds the production frontend bundle into `client/dist/`                                 |
| `npm run db:reset`       | Deletes the local SQLite database (stop the server first); next start creates an empty DB |
| `npm run issues:publish` | Maintainers only — creates labels and GitHub issues from `docs/issues/manifest.json`      |

## Project structure

```text
paisa/
├── .github/
│   ├── ISSUE_TEMPLATE/             # Bug report & feature request forms
│   ├── workflows/ci.yml            # Installs, tests, and builds on Node 22 & 24
│   └── pull_request_template.md
├── client/                         # React + Vite frontend
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/             # AppShell, CashFlowChart, SpendingSpiral,
│   │   │                           # Modal, ConfirmDialog, MonthSwitcher, CategoryIcon,
│   │   │                           # EmptyState, Icons, TransactionList, TransactionModal
│   │   ├── context/ToastContext.jsx
│   │   ├── hooks/useAnimatedNumber.js
│   │   ├── pages/                  # OverviewPage, TransactionsPage, BudgetsPage, NotFoundPage
│   │   ├── utils/                  # format.js (dates/months), money.js (₹/paise)
│   │   ├── api.js                  # Fetch wrapper + typed API methods
│   │   ├── constants.js            # Categories, category icons/tones, input limits
│   │   ├── App.jsx                 # Client routes
│   │   ├── main.jsx                # React entry point
│   │   └── styles.css              # Design tokens (CSS variables) + component styles
│   └── vite.config.js              # Dev server proxy (/api → :4000)
├── docs/
│   └── issues/                     # Curated SWOC backlog (beginner, intermediate, advanced)
├── scripts/
│   └── publish-issues.mjs          # Publishes labels & issues via GitHub CLI (`gh`)
├── server/                         # Express + SQLite API
│   ├── src/
│   │   ├── lib/                    # constants, httpError, months, validation
│   │   ├── routes/                 # /api/transactions, /api/summary, /api/budget
│   │   ├── services/               # transactions, summary, budget
│   │   ├── scripts/reset-db.js     # Implementation for `npm run db:reset`
│   │   ├── app.js                  # Express app factory (also used by tests)
│   │   ├── config.js               # Optional .env loading & defaults
│   │   ├── db.js                   # SQLite connection + schema setup (no seeding)
│   │   ├── index.js                # Entry point: opens DB, starts HTTP server
│   │   └── schema.sql              # Tables, constraints, and indexes
│   ├── test/                       # node --test suites: app, summary, transactions
│   └── data/                       # Local SQLite database directory (git-ignored)
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
└── package.json                    # Root scripts
```

## How it works

**Single-user, local-first design.** Paisa intentionally has no accounts, passwords, or remote sync. It runs locally on your computer against a single SQLite file so anyone can clone, run, and understand the entire stack in minutes. (If you ever deploy it beyond `localhost`, put it behind your own reverse-proxy authentication — see the security hardening issue in `docs/issues/advanced/`.)

**Database.** Two tables in [`server/src/schema.sql`](server/src/schema.sql):

- `transactions` — one row per entry (`id`, `type`, `title`, `amount_paise`, `category`, `occurred_on`, `notes`, `created_at`). Indexed on `(occurred_on DESC, id DESC)` and `(type)`.
- `settings` — small key/value table for preferences, currently storing `monthly_budget_paise` as integer paise text.

SQLite runs with `PRAGMA journal_mode = WAL` (for file databases) and `PRAGMA foreign_keys = ON`.

**Money.** All amounts are stored and returned as integer **paise** (`₹1 = 100 paise`). The client converts rupee input strings with `rupeesToPaise` and formats output with `formatINR` (`client/src/utils/money.js`), avoiding floating-point rounding drift.

**Categories and limits.** Kept in sync between `server/src/lib/constants.js` and `client/src/constants.js`:

- **Expense categories:** `Food & Dining`, `Rent`, `Transport`, `Shopping`, `Bills & Utilities`, `Health`, `Entertainment`, `Travel`, `Education`, `Other`
- **Income categories:** `Salary`, `Freelance`, `Business`, `Interest`, `Gifts`, `Other`
- **Limits:** amount `1`–`1_000_000_000` paise (₹1,00,00,000), title ≤ `80` chars, notes ≤ `300` chars, search query ≤ `100` chars.

## API reference

Base URL: `http://localhost:4000/api`. All request and response bodies are JSON. Error responses return `{ "error": "Human readable message" }`. All monetary amounts are integer paise.

### Endpoints

| Method   | Endpoint                     | Description                                                                 |
| -------- | ---------------------------- | --------------------------------------------------------------------------- |
| `GET`    | `/health`                    | Service health check                                                        |
| `GET`    | `/meta`                      | Currency (`INR`), expense/income categories, and `maxAmountPaise`           |
| `GET`    | `/transactions`              | List transactions newest first. Optional filters: `month`, `type`, `category`, `q` |
| `POST`   | `/transactions`              | Create a transaction (`type`, `title`, `amountPaise`, `category`, optional `occurredOn`, `notes`) |
| `PATCH`  | `/transactions/:id`          | Partially update a transaction (validates category matches type)            |
| `DELETE` | `/transactions/:id`          | Delete a transaction (`204 No Content`)                                     |
| `GET`    | `/summary`                   | Monthly totals, budget, category breakdown, and 6-month trend (`?month=YYYY-MM`) |
| `GET`    | `/budget`                    | Read the saved monthly budget (`{ monthlyBudgetPaise: number \| null }`)    |
| `PUT`    | `/budget`                    | Set (`{ monthlyBudgetPaise: 3000000 }`) or clear (`{ monthlyBudgetPaise: null }`) |

Notes:

- Unknown `/api/*` routes return `404 { "error": "API route not found." }`.
- Malformed JSON returns `400`; bodies over `100kb` return `413`.
- Search (`q`) escapes SQLite `LIKE` wildcards (`%`, `_`, `\`) so queries like `100%` match literally.
- `occurredOn` is strictly validated as a real `YYYY-MM-DD` calendar date (e.g. `2026-02-31` is rejected with `400`).

### Quick curl examples

```bash
# Check API health
curl http://localhost:4000/api/health

# Add an expense of ₹450.50 (45050 paise)
curl -X POST http://localhost:4000/api/transactions \
  -H "Content-Type: application/json" \
  -d '{"type":"expense","title":"Groceries","amountPaise":45050,"category":"Food & Dining","occurredOn":"2026-12-20"}'

# List December 2026 expenses matching "grocer"
curl "http://localhost:4000/api/transactions?month=2026-12&type=expense&q=grocer"

# Update just the title of transaction 1
curl -X PATCH http://localhost:4000/api/transactions/1 \
  -H "Content-Type: application/json" \
  -d '{"title":"Weekly groceries"}'

# Set a monthly budget of ₹30,000 (3000000 paise)
curl -X PUT http://localhost:4000/api/budget \
  -H "Content-Type: application/json" \
  -d '{"monthlyBudgetPaise":3000000}'

# Fetch the monthly summary + 6-month trend
curl "http://localhost:4000/api/summary?month=2026-12"

# Delete transaction 1 (returns 204)
curl -X DELETE http://localhost:4000/api/transactions/1
```

## Contributing with SWOC

Contributions of every size are welcome — code, accessibility, tests, docs, design, and reviews. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** before opening a PR, and follow our **[Code of Conduct](CODE_OF_CONDUCT.md)**.

**How to pick work**

1. Browse the **Issues** tab on GitHub (or the prepared backlog in [`docs/issues/`](docs/issues/README.md)).
2. Filter by difficulty label:
   - `beginner` (+ `good first issue`) — focused frontend and documentation improvements
   - `intermediate` — full-stack features touching API, schema, and UI
   - `advanced` — testing/CI expansion, recurring entries, receipt uploads, multi-currency, backups, Docker, and security hardening
3. Comment on the issue with a short plan and **wait to be assigned** before coding.
4. Branch from `main`, run `npm test` and `npm run build`, and link your issue in the PR with `Closes #<number>`.

> **Maintainers:** once the repo is pushed to GitHub with an `origin` remote and `gh` is authenticated, publish all 13 labels and 19 issues with `npm run issues:publish`. Run `npm run issues:publish -- --dry-run` first to preview safely.

## Troubleshooting

| Problem | Fix |
| ------- | --- |
| `Could not reach the Paisa API` in the browser | Confirm `npm run dev` is running both processes, or start the API separately with `npm run dev:server`. |
| Port `4000` or `5173` is already in use | Stop the other process. For the API, change `PORT` in `server/.env` and update the proxy target in `client/vite.config.js`. |
| `better-sqlite3` fails to install or build | Verify `node -v` is 22 or newer, remove the affected `node_modules/` folder, and re-run `npm run setup`. |
| `npm run db:reset` says the database could not be deleted | Stop the running API/dev server first (SQLite locks the file while open), then run `npm run db:reset` again. |
| Local data looks stale after pulling schema changes | Stop the server, run `npm run db:reset`, and restart `npm run dev` to recreate the tables cleanly. |

## License

Released under the [MIT License](LICENSE). By contributing, you agree that your contributions will be licensed under the same terms.
