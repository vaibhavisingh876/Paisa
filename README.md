# SplitEase

**Shared expenses, settled simply.** SplitEase is a full-stack web app for groups — trips, flatmates, teams, birthday squads — to log shared expenses, see exactly who owes whom, and settle up with the fewest possible transfers.

This repository is an **open-source starter project for SWOC (Social Winter of Code)**. It ships as a working product with a clear roadmap of scoped issues at **beginner, intermediate, and advanced** levels, so first-time contributors and experienced developers can all find meaningful work. See [`docs/issues/`](docs/issues/README.md).

[![License: MIT](https://img.shields.io/badge/license-MIT-1e7a55.svg)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-1e7a55.svg)](https://nodejs.org)
[![SWOC friendly](https://img.shields.io/badge/SWOC-contributor%20friendly-e9a23b.svg)](CONTRIBUTING.md)

---

## What works today

- **Groups** — create a group with any two or more members and a short description.
- **Expenses** — add an expense with title, amount (₹), payer, category, date, and notes.
- **Two split modes** — split **equally** among selected people, or enter **exact amounts** per person with a live "left to allocate" indicator.
- **Live balances** — every member sees how much they paid, how much they owe, and their net position ("Gets back" / "Owes" / "Settled up").
- **Settle-up suggestions** — a greedy fewest-transfers algorithm tells the group who should pay whom to clear all balances.
- **Per-expense breakdown** — expand any expense to see each person's share.
- **Money-safe arithmetic** — amounts are stored and calculated as integer paise, never floating-point rupees.
- **Demo data included** — three groups, six people, and 19 expenses are seeded automatically on first run.
- **Validation with helpful errors** — on both the client and the API.
- **Responsive base layout** — with room for polish (see the issue backlog).

> SplitEase is a real product in progress: new features, tests, authentication, and polish are tracked as open issues. Pick one and make it yours.

## Tech stack

| Layer      | Technology                                                   |
| ---------- | ------------------------------------------------------------ |
| Frontend   | React 19, Vite 8, React Router 7, plain CSS with design tokens |
| Backend    | Node.js, Express 4                                           |
| Database   | SQLite via `better-sqlite3` (no separate database server)    |
| Testing    | Node's built-in test runner (`node --test`) + `fetch`         |
| Tooling    | npm scripts, `concurrently`, GitHub Actions CI               |

## Prerequisites

- **Node.js 22 or newer** — check with `node -v` (`.nvmrc` is set to 22 LTS; Node 24 also works).
- **npm 10+** — ships with Node.js.
- **Git** — to fork and clone the repository.
- No database installation is needed. SQLite creates a file for you on first run.

## Getting started

```bash
# 1. Fork this repository on GitHub, then clone YOUR fork
git clone https://github.com/<your-github-username>/splitease.git
cd splitease

# 2. Install dependencies for the root, API and web app
npm run setup

# 3. Start the API and the React app together
npm run dev
```

Open **http://localhost:5173** in your browser. The demo groups load automatically the first time the API starts.

| Service          | URL                              |
| ---------------- | -------------------------------- |
| React app (Vite) | http://localhost:5173            |
| API              | http://localhost:4000/api        |
| API health check | http://localhost:4000/api/health |

> On first run the server creates `server/data/splitease.db` and fills it with demo data. It is git-ignored.

### Reset the demo data

```bash
npm run seed
```

This wipes the local database and re-seeds the original groups, members, and expenses. Refresh the browser afterwards.

### Run the apps separately (optional)

```bash
# Terminal 1 — API only (restarts on file changes)
npm run dev:server

# Terminal 2 — React app only
npm run dev:client
```

### Environment variables

Everything works with zero configuration. To customise, copy the example file and edit it:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

| Variable        | Where          | Default                     | Purpose                                             |
| --------------- | -------------- | --------------------------- | --------------------------------------------------- |
| `PORT`          | `server/.env`  | `4000`                      | Port the Express API listens on                     |
| `DB_FILE`       | `server/.env`  | `data/splitease.db`         | SQLite file, relative to the `server/` folder       |
| `CLIENT_ORIGIN` | `server/.env`  | `http://localhost:5173`     | Origin allowed by CORS                              |
| `VITE_API_URL`  | `client/.env`  | `/api` (proxied by Vite)    | API base URL used by the browser                    |

> If you change `PORT`, update the proxy target in `client/vite.config.js` too.

## Root scripts

| Command                 | What it does                                                    |
| ----------------------- | --------------------------------------------------------------- |
| `npm run setup`         | Installs dependencies in the root, `server/` and `client/`      |
| `npm run dev`           | Runs the API and React app together                             |
| `npm run dev:server`    | Runs only the API with `node --watch`                           |
| `npm run dev:client`    | Runs only the Vite dev server                                   |
| `npm test`              | Runs the backend smoke tests (`node --test`)                    |
| `npm run build`         | Builds the production frontend into `client/dist`               |
| `npm run seed`          | Resets the SQLite database and loads fresh demo data            |
| `npm run issues:publish`| Maintainers only — publishes the backlog in `docs/issues/` to GitHub Issues using the GitHub CLI |

## Project structure

```text
splitease/
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug report & feature request forms
│   ├── workflows/ci.yml         # Installs, tests, and builds on every push/PR
│   └── pull_request_template.md
├── client/                      # React + Vite frontend
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── components/          # Header, Modal, cards, ExpenseModal, panels…
│   │   ├── pages/               # DashboardPage, GroupPage, NotFoundPage
│   │   ├── utils/               # money.js (₹ / paise), format.js (dates, initials)
│   │   ├── api.js               # Fetch wrapper + API methods
│   │   ├── constants.js         # Categories, group colours
│   │   ├── App.jsx              # Routes
│   │   └── styles.css           # Design tokens (CSS variables) + all styles
│   └── vite.config.js           # Dev server proxy (/api → :4000)
├── docs/
│   └── issues/                  # SWOC issue backlog grouped by difficulty
├── scripts/
│   └── publish-issues.mjs       # Creates labels + GitHub issues from the manifest
├── server/                      # Express + SQLite API
│   ├── src/
│   │   ├── app.js               # Express app factory (used by tests too)
│   │   ├── index.js             # Entry point: opens DB, starts server
│   │   ├── db.js                # SQLite connection + auto-seed on empty DB
│   │   ├── schema.sql           # Tables and indexes
│   │   ├── seed.js              # Demo users, groups, expenses
│   │   ├── config.js            # Loads server/.env (optional)
│   │   ├── lib/                 # constants, HttpError, expenseMath, balances
│   │   ├── routes/              # /api/users, /api/groups
│   │   ├── services/groups.js   # Validation + data access for groups/expenses
│   │   └── scripts/reset-db.js  # `npm run seed`
│   ├── test/                    # API smoke tests (node --test)
│   └── data/                    # SQLite file lives here (git-ignored)
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── LICENSE
└── package.json                 # Root scripts
```

## How it works

**Database.** Five tables: `users`, `groups`, `group_members` (many-to-many), `expenses` and `expense_splits`. Every expense has one payer and one split row per person sharing it. See [`server/src/schema.sql`](server/src/schema.sql).

**Money.** All amounts are stored as integer **paise** (`₹1 = 100 paise`). The browser converts rupees to paise when you submit the form; the API returns paise; the UI formats them as Indian rupees (`₹1,15,000`). No floating-point maths ever touches a balance.

**Equal splits.** `computeEqualSplits` in [`server/src/lib/expenseMath.js`](server/src/lib/expenseMath.js) divides the amount evenly and gives leftover paise (at most one each) to the first participants — so shares always add up to the exact total. Example: ₹100 split among 3 people → ₹33.34, ₹33.33, ₹33.33.

**Balances.** For each member: `net = total paid − total owed`. Positive means the group owes them; negative means they owe the group. See [`server/src/lib/balances.js`](server/src/lib/balances.js).

**Settle up.** The largest debtor pays the largest creditor, repeatedly, until every balance is zero. Each transfer clears at least one person, so `N` people need at most `N − 1` payments. This is a suggestion list only — recording real settlements is an open intermediate issue.

## API reference

Base URL: `http://localhost:4000/api`. All request and response bodies are JSON. Errors look like `{ "error": "Human readable message" }`.

| Method | Endpoint                    | Description                                                        |
| ------ | --------------------------- | ------------------------------------------------------------------ |
| GET    | `/health`                   | Service health check                                               |
| GET    | `/meta`                     | Supported categories and currency                                  |
| GET    | `/users`                    | List all users (demo people until auth lands)                      |
| GET    | `/groups`                   | List groups with member count, expense count, total spend, members |
| POST   | `/groups`                   | Create a group: `{ name, description?, memberIds }`                |
| GET    | `/groups/:id`               | Group detail: members, expenses, balances, settlement suggestions  |
| POST   | `/groups/:id/expenses`      | Add an expense (equal or exact split)                              |

### `POST /api/groups` example

```bash
curl -X POST http://localhost:4000/api/groups \
  -H "Content-Type: application/json" \
  -d '{"name":"Weekend Trek","description":"Rajmachi trail","memberIds":[1,2,3]}'
```

### `POST /api/groups/:id/expenses` example

```bash
# Equal split — 4 people share ₹640
curl -X POST http://localhost:4000/api/groups/1/expenses \
  -H "Content-Type: application/json" \
  -d '{"title":"Auto ride","amountPaise":64000,"paidBy":2,"category":"Travel","splitMode":"equal","participantIds":[1,2,3,4]}'

# Exact split — shares must add up to amountPaise
curl -X POST http://localhost:4000/api/groups/1/expenses \
  -H "Content-Type: application/json" \
  -d '{"title":"Scooter rentals","amountPaise":180000,"paidBy":4,"category":"Travel","splitMode":"exact","splits":[{"userId":1,"amountPaise":40000},{"userId":2,"amountPaise":50000},{"userId":3,"amountPaise":45000},{"userId":4,"amountPaise":45000}]}'
```

Amount rules: `amountPaise` is a positive integer up to `1_000_000_000` (₹1 crore). `category` defaults to `Other`; `spentOn` defaults to today (`YYYY-MM-DD`); `splitMode` defaults to `equal`.

## Demo data

First run seeds:

- **Goa Trip 2026** — 4 friends, 8 expenses (stay, travel, food, shopping)
- **Flat 402 — Monthly Bills** — 4 flatmates, 7 expenses (rent, utilities, groceries)
- **Diya's Birthday Surprise** — 4 friends, 4 expenses

Plus 6 demo users. The demo has **no authentication yet** — everyone is treated as a shared workspace. Adding real accounts is an advanced issue.

## Contributing with SWOC

We welcome contributions of every size — code, docs, design, testing, and reviews. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** before you start, and follow our **[Code of Conduct](CODE_OF_CONDUCT.md)**.

**How to pick work**

1. Browse the **Issues** tab on GitHub (or the draft backlog in [`docs/issues/`](docs/issues/README.md)).
2. Filter by difficulty label:
   - `beginner` (+ `good first issue`) — small, well-scoped frontend/docs tasks
   - `intermediate` — full-stack features touching API + UI
   - `advanced` — architecture-level work (auth, tests, recurring expenses, Docker…)
3. Comment on the issue to get assigned **before** you start coding. Wait for a maintainer to assign it to you.
4. Branch from `main`, follow the PR checklist, and link your issue with `Closes #<number>`.

> **Maintainers:** the starter backlog lives in `docs/issues/` as Markdown with a `manifest.json`. Create labels and GitHub issues in one go with `npm run issues:publish` (requires the [GitHub CLI](https://cli.github.com) and a pushed repo with an `origin` remote). Pass `--dry-run` to preview first.

## Troubleshooting

| Problem | Fix |
| ------- | --- |
| `Could not reach the SplitEase API` in the browser | Make sure `npm run dev` is running both processes, or start the API with `npm run dev:server`. |
| Port `4000` or `5173` already in use | Stop the other process. For the API, set `PORT` in `server/.env` and update the proxy target in `client/vite.config.js`. |
| `better-sqlite3` fails to install | Confirm `node -v` is 22 or newer, delete `node_modules` in that folder, and run `npm run setup` again. |
| Data looks stale or broken after testing | Run `npm run seed` to reset the database to demo data. |
| Page shows "We couldn't find that group" | The group was removed or the id is wrong. Go back to the dashboard. |

## License

Released under the [MIT License](LICENSE). By contributing, you agree that your contributions will be licensed under the same terms.
