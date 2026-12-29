# Add a dark theme with a saved preference

**Area:** frontend · **Difficulty:** beginner · **Good first issue**

## Context

Paisa ships a single light theme. The palette lives in CSS custom properties at the top of `client/src/styles.css` (`:root { color-scheme: light; ... }`) and most components already use those variables instead of raw hex values. There is no theme switch and no saved preference, so the app stays light even if the user prefers dark mode at night.

## Current behaviour

- `client/index.html` sets `<meta name="theme-color" content="#101520" />`.
- `:root` declares `color-scheme: light` and light surface/text tokens (`--bg`, `--surface`, `--ink`, `--line`, and so on) alongside the midnight navy header stage (`--stage`).
- A handful of values are still hard-coded outside the tokens (for example the `::selection` colour, the modal backdrop, `.skeleton`, input focus rings, and the category `tone-*` chips).
- There is no way to switch themes and nothing is stored in `localStorage`.

## Scope

- Add a **System / Light / Dark** preference (a compact toggle in the top navigation bar, accessible on both desktop and mobile).
- Define dark values for the existing tokens under a `[data-theme='dark']` selector (or equivalent) and update `color-scheme` accordingly.
- Default to `System`, which follows `prefers-color-scheme`. A manual choice is saved in `localStorage` under a single key and restored before first paint so the page does not flash light-then-dark.
- Make sure every screen looks intentional in dark mode: Overview (midnight stage + spline chart, Reports spiral card, breakdown bars, recent transactions), Transactions (pill rail, filters, date-grouped rows, empty state), Budgets (progress bar, category list), modals, confirm dialog, toasts, skeletons and the 404 page.
- Keep the midnight navy stage and the sky / teal / plum / gold / coral accents recognisable; dark mode should not just be inverted colours.
- Respect `prefers-reduced-motion` (already handled globally) and keep focus rings clearly visible on dark surfaces.

## Acceptance criteria

- [ ] Switching between System, Light and Dark updates the UI immediately without a reload.
- [ ] The chosen preference survives a reload; System follows OS changes live.
- [ ] There is no flash of the wrong theme on load.
- [ ] Text, muted text, borders and chart bars remain readable in dark mode (aim for WCAG AA contrast for body text and controls).
- [ ] No component falls back to a light-only hard-coded colour (check modals, toasts, skeletons and the 404 card).
- [ ] `npm run build` passes and the change is verified at a desktop width and at ≤ 430px.

## Hints

- Convert leftover hard-coded colours in `client/src/styles.css` into tokens first; that makes the dark overrides a single block.
- A tiny `ThemeContext` (or a module in `client/src/utils/`) with `useEffect` to apply `data-theme` on `<html>` keeps the toggle and the save logic in one place.
- `color-scheme` also styles native date-picker popups and scrollbars — set it per theme.

## Out of scope

- Custom accent colours or user-editable themes.
- Changing category colours (see the category palette in `client/src/constants.js`).
