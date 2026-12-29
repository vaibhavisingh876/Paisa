# Run an accessibility audit and fix what it finds

**Area:** frontend · **Difficulty:** beginner

## Context

A lot of accessibility groundwork is already in Paisa: semantic landmarks, a skip link, labelled form fields with `aria-invalid` / `aria-describedby` and focus-to-first-error, an accessible modal with a focus trap and focus restore, `aria-live` regions for toasts, the month label and the transaction count, progress bars with `aria-valuetext`, a text alternative for the cash-flow chart, screen-reader text for the +/− amount signs, and reduced-motion support. What is missing is a **systematic audit** — nobody has run an automated checker or a screen reader through the whole app end to end, and a few small things are known or likely to be off.

## Known / likely gaps to verify

- The table headers in `client/src/components/TransactionList.jsx` already use `scope="col"`, but the table itself has no `<caption>` or accessible name naming the list (for example “Recent transactions” or “Transactions matching your filters”).
- The category grid error message (`errors.category`) has no `id` / `aria-describedby` link to the group.
- The character counter next to Notes is `aria-hidden`; screen-reader users get no limit hint until they exceed it.
- The cash-flow chart has an `aria-label` summary, but the bars themselves are not described; check whether the summary is enough or whether a visually hidden data table is better.
- Icon buttons have `aria-label` / `title`; confirm they read well out of context (e.g. “Edit Coffee”) and not just “button”.
- Modal triggers: after saving or deleting, focus should land somewhere sensible (the list heading, the next row, or the Add button) — verify and fix if focus is lost to `<body>`.
- Compute contrast for muted text (`--ink-3` on `--surface`, `--bg`, `--surface-sunken`), the amber `--warning` on `--amber-soft`, placeholders and the disabled button state.
- Check keyboard-only navigation through all three pages, the filters, the transaction sheet and confirm dialog, and check the app at 200% zoom and 400% zoom (reflow).
- Check the sticky top navigation bar, floating mobile `+` button, and skip link are reachable on narrow screens.

## Scope

- Run Lighthouse (Accessibility) and an axe-core scan (browser extension or `@axe-core/cli`) on `/`, `/transactions`, `/budgets`, an open add-transaction modal, the delete confirmation and `/this-page-does-not-exist`.
- Do one manual pass with a screen reader (NVDA, VoiceOver or Orca) through: add a transaction (including triggering both validation errors), edit it, delete it, change the month, set a budget, and use the filters.
- Fix every real issue you find, or open a follow-up issue for anything that needs a design decision.
- Record the before/after results in the PR description: tool + score, screen reader + browser, and a short list of fixes.

## Acceptance criteria

- [ ] Lighthouse Accessibility and axe report zero violations on the pages/states listed above (colour-contrast included).
- [ ] Manual keyboard pass reaches and operates every control with a visible focus indicator; no keyboard traps outside the modal.
- [ ] After saving/deleting from a modal, focus is not lost to `<body>` and lands on a meaningful element.
- [ ] Screen reader announces form errors, the amount sign (income/expense), the month change, filter result counts and toasts correctly.
- [ ] The UI remains fully usable at 200% zoom and on a 320px-wide viewport.
- [ ] `npm run build` passes; changes stay within accessibility fixes (no visual redesign).

## Hints

- `@axe-core/cli` can be run ad hoc with `npx` without adding it to `package.json`; Lighthouse is built into Chromium/Chrome devtools.
- Prefer native HTML fixes (labels, `scope`, `<caption>`, `fieldset`/`legend`) over adding more ARIA.
- Contrast ratios can be checked with any WCAG contrast tool; keep the existing palette if possible by darkening the text token rather than changing backgrounds.

## Out of scope

- Dark theme contrast (handled by the dark-mode issue).
- Adding automated accessibility tests to CI (see the testing issue — you may suggest it there).
- Visual redesign of any page.
