# SplitEase issue backlog (SWOC starter tasks)

This folder contains a curated set of **24 scoped issues** that turn the working SplitEase starter into a richer product. Every issue includes context, current behaviour, a concrete scope, acceptance criteria, hints, and out-of-scope notes — so a contributor can pick it up without guesswork and a mentor can review against clear criteria.

## Difficulty map

| Level | Count | Labels | Folder |
| ----- | ----- | ------ | ------ |
| Beginner | 8 | `beginner`, some `good first issue`, `SWOC` | [`beginner/`](beginner/) |
| Intermediate | 9 | `intermediate`, `SWOC` | [`intermediate/`](intermediate/) |
| Advanced | 7 | `advanced`, `SWOC` | [`advanced/`](advanced/) |

### Beginner — good first contributions

| # | Title | Area |
| - | ----- | ---- |
| B1 | Add dark mode with a saved theme preference | frontend |
| B2 | Audit and polish the mobile layout | frontend |
| B3 | Give expense categories distinct icons and colours | frontend |
| B4 | Polish loading skeletons, empty states and error states | frontend |
| B5 | Improve validation accessibility in the add-expense form | frontend |
| B6 | Add quick search to the dashboard groups list | frontend |
| B7 | Accessibility pass: modal focus management, skip link, contrast | frontend |
| B8 | Write `docs/ARCHITECTURE.md` | documentation |

### Intermediate — full-stack features

| # | Title | Area |
| - | ----- | ---- |
| I1 | Edit an existing expense | backend, frontend |
| I2 | Delete an expense with confirmation | backend, frontend |
| I3 | Add percentage and shares split modes | backend, frontend |
| I4 | Record settlement payments and reflect them in balances | backend, frontend |
| I5 | Edit group details and manage members | backend, frontend |
| I6 | Add search, filters and sorting to the group expense list | frontend |
| I7 | Paginate group expenses with "Load more" | backend, frontend |
| I8 | Add a spending insights panel | frontend |
| I9 | Export expenses and balances as CSV | backend, frontend |

### Advanced — architecture & platform work

| # | Title | Area |
| - | ----- | ---- |
| A1 | Add authentication and per-user authorization | backend, frontend, security |
| A2 | Build a comprehensive test suite and expand CI | backend, frontend, testing |
| A3 | Support recurring expenses (weekly / monthly) | backend, frontend |
| A4 | Attach receipt images to expenses | backend, frontend, security |
| A5 | Add multi-currency groups with exchange rates | backend, frontend |
| A6 | Docker + production build serving | devops, backend |
| A7 | Harden the API: security headers, rate limiting, validation layer | backend, security |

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
- **One issue → one PR** where possible; large advanced issues may be split into sub-PRs (each issue lists a suggested split where relevant).
- **Review with the acceptance criteria:** if an issue's AC is unclear, improve the issue or ask the contributor to propose a plan in the comments before coding.
- **Overlaps:** some issues touch the same files (e.g. I1 edit + I2 delete in `ExpenseModal` / `ExpenseList`; B3 categories + I8 insights colours; A1 auth + A7 security). That's fine — slightly more advanced contributors coordinate in comments; avoid assigning two overlapping issues to the same newcomer at once.
- **After SWOC:** keep the labels (`beginner`, `intermediate`, `advanced`, `good first issue`) for regular contributors, and add new issues using the templates in `.github/ISSUE_TEMPLATE/`.
