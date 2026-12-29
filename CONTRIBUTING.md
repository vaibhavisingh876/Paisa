# Contributing to SplitEase

First off — thank you for considering a contribution! SplitEase is built for **SWOC (Social Winter of Code)** as a real, working project that beginners and experienced developers can improve together.

This guide explains how to claim an issue, set up the project, write code that fits in, and get your pull request merged smoothly.

---

## Code of Conduct

Everyone who participates in this project is expected to follow our [Code of Conduct](CODE_OF_CONDUCT.md). Be kind, be patient, and assume good intent. Harassment or disrespectful behaviour will not be tolerated.

---

## Ways to contribute

You do not need to be an expert to help.

- **Code** — fix bugs, build new features, improve accessibility or performance.
- **Documentation** — clarify setup steps, write API examples, improve comments, fix typos.
- **Design** — suggest UI improvements, icons, or better empty/error states (attach mockups to an issue).
- **Testing** — write automated tests, or manually verify PRs on different screen sizes.
- **Reviewing** — give thoughtful feedback on other contributors' pull requests.
- **Community** — answer questions, welcome newcomers, help triage new issues.

---

## SWOC workflow (issue → merged PR)

### 1. Find an issue you like

Browse the **Issues** tab on GitHub. Each issue has:

| Label | Meaning |
| ----- | ------- |
| `beginner` | Small, well-scoped task — great for your first PR |
| `intermediate` | Full-stack feature touching API and/or UI |
| `advanced` | Larger architectural work or non-trivial logic |
| `good first issue` | Extra-gentle onboarding tasks (subset of `beginner`) |
| `frontend`, `backend`, `documentation`, `testing`, `devops`, `security` | Area of the codebase |
| `SWOC` | Part of the SWOC starter backlog |

Read the issue description, acceptance criteria, and hints **fully** before commenting.

### 2. Claim it

- Comment on the issue: "I'd like to work on this. My plan is …" (a short plan helps mentors spot blockers early).
- **Wait to be assigned** before starting work. Issues are assigned on a first-come, first-served basis.
- One issue at a time for beginners — finish and get a PR merged before claiming another.
- If you are blocked or can no longer work on an assigned issue, comment within **3 days** so it can be reassigned.
- Issues with no activity for **7 days** after assignment may be unassigned and returned to the pool.

> Found a bug or have an idea that is not in the backlog? Open an issue using the **Bug report** or **Feature request** template first. Wait for a maintainer to label/approve it before writing code.

### 3. Fork and branch

```bash
# Fork the repository on GitHub, then:
git clone https://github.com/<your-github-username>/splitease.git
cd splitease
git remote add upstream https://github.com/<maintainer-username>/splitease.git

# Always branch from the latest main
git fetch upstream
git checkout -b feat/42-dark-mode upstream/main
```

**Branch naming**

| Type | Pattern | Example |
| ---- | ------- | ------- |
| Feature | `feat/<issue-number>-<short-slug>` | `feat/42-dark-mode` |
| Bug fix | `fix/<issue-number>-<short-slug>` | `fix/57-mobile-overflow` |
| Docs | `docs/<issue-number>-<short-slug>` | `docs/58-architecture-readme` |
| Tests / refactor / chore | `test/…`, `refactor/…`, `chore/…` | `test/73-api-coverage` |

### 4. Set up and build

Follow the [Getting started](README.md#getting-started) section of the README. The short version:

```bash
npm run setup   # installs root + server + client dependencies
npm run dev     # API on :4000, React app on :5173
npm run seed    # resets demo data whenever you need a clean slate
```

### 5. Work on the issue

- Keep changes focused on the issue. Unrelated refactors make reviews slower and may be rejected.
- Follow the [coding guidelines](#coding-guidelines) below.
- Update documentation (README, comments) when your change affects setup, API behaviour, or the data model.
- For UI changes, check your work in the browser at desktop and mobile widths (and both split modes in the expense form).

### 6. Commit

Write clear commits in the [Conventional Commits](https://www.conventionalcommits.org/) style:

```text
feat(expenses): add delete endpoint with cascade cleanup
fix(client): keep settle-up amounts from wrapping on small screens
docs(readme): document the VITE_API_URL variable
test(api): cover exact-split validation errors
```

- Use the imperative mood ("add", not "added").
- Reference the issue in the commit body when useful (`Refs #42`).
- Keep commits small and logical.

### 7. Open a pull request

Push your branch and open a PR against `main`. The PR template will guide you:

- **Summary** of what changed and why.
- **`Closes #<issue-number>`** so the issue closes automatically on merge.
- **How you tested it** — commands run, steps followed, edge cases checked.
- **Screenshots or a short screen recording** for UI changes (before/after if possible).
- **Checklist** — code follows guidelines, tests pass, docs updated, no secrets committed.

Open a **draft PR** early if you want feedback while you are still working.

### 8. Review and merge

- A mentor/maintainer will review your PR, usually within **2–4 days**.
- CI must be green (dependency install, tests, production build).
- Address feedback by pushing new commits to the same branch. Please reply to every comment so reviewers know what you changed.
- Once approved, a maintainer will **squash-merge** your PR. 🎉 Your contribution is now part of SplitEase!

---

## Coding guidelines

### General

- Node.js **22+**, ES modules (`import`/`export`) everywhere, modern JavaScript.
- 2-space indentation, semicolons, single quotes, trailing commas in multi-line structures (see `.editorconfig`).
- No secrets, tokens, or personal `.env` files in commits.
- Avoid adding new dependencies unless the issue asks for it. If you think one is needed, discuss it in the issue first.

### Backend (`server/`)

- **Validate everything** in the service layer (`server/src/services/`) and throw `HttpError(status, message)` for expected failures. The central handler in `app.js` returns `{ error }`.
- **Money is always integer paise.** Never use `parseFloat` on rupees or store decimal rupees.
- **Use transactions** (`db.transaction(...)`) when a single operation writes to more than one table.
- **Use parameterised queries** (`?` placeholders). Never interpolate user input into SQL strings.
- **Keep the app factory testable.** `createApp(db)` lives in `app.js`; entry-point code belongs only in `index.js` / `scripts/`.
- **Keep SQLite schema in `schema.sql`** in sync with any new tables/columns. The database is recreated from this file, so test your change with `npm run seed`.
- Add or update a smoke test in `server/test/` when you add an endpoint or change validation.

### Frontend (`client/`)

- Function components with hooks; no class components.
- Put reusable UI in `src/components/`, route-level views in `src/pages/`, pure helpers in `src/utils/`, API calls in `src/api.js`.
- **Never call `fetch` directly in components** — add a method to `src/api.js` so error handling stays consistent.
- **Format money only with `formatINR` and parse rupee input only with `rupeesToPaise`** (`src/utils/money.js`).
- **Style with the CSS variables in `src/styles.css`** (e.g. `var(--primary)`, `var(--surface)`, `var(--text-muted)`). Avoid hard-coded hex colours so future themes stay easy.
- Give every input a `<label>`, every button an accessible name, and every image/icon meaningful `alt`/`aria-hidden`.
- Keep the UI usable on mobile (≥ 360px wide) and with a keyboard only.

### Documentation

- Update the README or add code comments when behaviour, scripts, API payloads, or environment variables change.
- Use fenced code blocks with a language tag and test any command you document.

---

## Checks before you open a PR

Run these from the repository root:

```bash
npm test          # backend smoke tests
npm run build     # production frontend build
```

- Both must pass with no errors.
- Start the app (`npm run dev`) and manually verify the flow you changed.
- `git status` should show only intended files — no `.env`, no `*.db`, no `node_modules`, no `client/dist`.

---

## Review process (for maintainers / mentors)

- Review within 2–4 days where possible; acknowledge PRs even if a full review will take longer.
- Be specific and kind. Explain *why* a change is requested and link to docs or examples.
- Check: scope matches the issue, validation exists on the server, money uses paise, accessibility basics are covered, tests/docs updated, no unrelated changes.
- Only merge when CI is green and at least one maintainer has approved. Use **squash and merge** with a Conventional Commit title.
- Thank the contributor and mention their work in release notes where relevant.

---

## Reporting bugs and requesting features

- Search existing issues first to avoid duplicates.
- Use the **Bug report** template: steps to reproduce, expected vs actual, screenshots/console output, environment (OS, Node version, browser).
- Use the **Feature request** template: problem, proposed solution, alternatives considered, and which difficulty label you think fits.
- For **security vulnerabilities**, please do not open a public issue — contact the maintainers privately (see the repository profile) and give them time to respond before disclosure.

---

## Recognition

Every merged PR is credited in the project history. SWOC participants: your contributions count toward the program only when they are made during the program window under the program's rules — follow your mentor's guidance for tracking.

---

## Questions?

Open a draft PR or issue and tag a maintainer, or ask in the SWOC community channel. No question is too small — we would rather help you early than see you struggle silently.

Thank you for making SplitEase better! 💚
