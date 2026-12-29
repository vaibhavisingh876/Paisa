## Summary

Add a well-tested dark theme with a toggle in the header that remembers the user's choice.

## Current state

- All colours live as CSS custom properties in `:root` in [`client/src/styles.css`](../../../client/src/styles.css), which makes theming straightforward.
- There is no dark palette, no theme toggle, and no persistence yet.
- A few colours are hard-coded outside the token block (for example overlay/backdrop colours, error banner text colours, the category tile backgrounds, and shadow values).

## What to build

1. Add a `[data-theme='dark']` (or `.dark`) block in `styles.css` overriding **every** colour token so the whole app — header, cards, modals, banners, form controls, avatars' stacking ring, split panel, balance/settlement states — is legible in dark mode. Prefer tokens over one-off overrides; add new tokens if something has no variable today.
2. Add a theme toggle button to `client/src/components/Header.jsx` with a sun/moon icon (add icons to `Icons.jsx`), an accessible name (`aria-label="Switch to dark theme"` etc.), and `aria-pressed` or clear state text. Place it on the right side of the header.
3. Theme logic in a small helper/hook (for example `client/src/hooks/useTheme.js`):
   - First visit: follow `window.matchMedia('(prefers-color-scheme: dark)')`.
   - Toggling stores the explicit choice in `localStorage` (e.g. key `splitease:theme` with `"light"` / `"dark"`).
   - Reloading keeps the saved choice; if the user has never chosen, keep following the OS preference (listen for changes).
4. Prevent a flash of the wrong theme: set the theme attribute on `<html>` **before** React mounts (a tiny inline script in `client/index.html` that reads `localStorage` / `matchMedia`).
5. Update `<meta name="theme-color">` when the theme changes.

## Acceptance criteria

- [ ] Toggle in the header switches the entire app between light and dark instantly.
- [ ] Choice survives a page reload; clearing storage falls back to the OS preference.
- [ ] No flash of light/dark theme on first paint when a preference is saved.
- [ ] Text and controls meet WCAG AA contrast (4.5:1 for body text, 3:1 for large text/UI boundaries) in both themes — check buttons, badges, error banners, `category-pill`, `split-status`, placeholders, and focus rings.
- [ ] Dashboard, group page, both modals, empty/error states, and the 404 page all look intentional in dark mode.
- [ ] Toggle is reachable and operable with the keyboard and announces its state to screen readers.
- [ ] `npm run build` passes.

## Hints

- Start by listing every `var(--…)` used across `styles.css`; each needs a dark value.
- The modal backdrop and sticky header already use alpha colours — decide whether they should become tokens.
- Keep the toggle state in React in sync with what the inline script applied to `<html>`.

## Out of scope

- More than two themes, per-group themes, or a theme picker page.
- Changing the brand colours (green/amber) themselves.
