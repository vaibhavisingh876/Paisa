## Summary

Run a focused accessibility pass across the app: modal focus management, skip navigation, landmarks, keyboard access, and contrast.

## Current state

Some accessibility basics are already in place (`lang="en"`, labelled form fields, `aria-label` on icon buttons, `role="dialog"` + `aria-modal`, Escape closes modals, visible `:focus-visible` outline, reduced-motion support). Known gaps:

- **Modals** (`client/src/components/Modal.jsx`) do not trap focus, do not restore focus to the trigger when closed, and use `aria-label` instead of `aria-labelledby` pointing at the visible title.
- No **skip-to-content** link; keyboard users must tab through the header each time.
- Decorative/meaningful SVG and avatar usage is inconsistent — audit `Avatar.jsx`, `AvatarStack.jsx`, `LogoMark`, and icons.
- Expandable `<details>` summaries and settlement arrows rely on default browser rendering; verify announcements.
- No systematic contrast check has been done.

## What to build

1. **Modal focus management:**
   - When a modal opens, move focus into it (first focusable element, or the dialog container).
   - Trap Tab/Shift+Tab within the modal while it is open.
   - On close, restore focus to the element that opened it (e.g. the "Add expense" or "New group" button).
   - Connect the dialog to its heading with `aria-labelledby` (keep an accessible name for every modal) and associate any subtitle via `aria-describedby` where helpful.
   - Make sure both `CreateGroupModal` and `ExpenseModal` benefit (they share `Modal.jsx`).
2. **Skip link:** add a "Skip to main content" link as the first focusable element in `App.jsx` that becomes visible on focus and moves focus to `<main>` (give `<main>` an id and `tabIndex={-1}`).
3. **Landmarks & headings:** confirm one `<header>`, one `<main>`, one `<footer>`, each page has exactly one `<h1>`, and section headings follow a logical order. Fix any issues you find.
4. **Keyboard walkthrough:** complete every core flow with the keyboard only — dashboard → open group → open Add expense → fill both split modes → submit, create a group, open/close details — and fix anything unreachable or confusing.
5. **Contrast & visual audit:** check text/background and UI boundary contrast in light mode (browser DevTools contrast checker or Lighthouse). Adjust tokens in `styles.css` where needed (e.g. muted text on muted surfaces, placeholder colour, category pills, error text on error backgrounds).
6. **Document** what you audited and fixed in the PR. Include Lighthouse accessibility scores before/after for the dashboard and a group page.

## Acceptance criteria

- [ ] Opening either modal moves focus inside; Tab and Shift+Tab cycle within the modal only.
- [ ] Closing a modal (button, Escape, or backdrop click) returns focus to the control that opened it.
- [ ] Dialogs are labelled by their visible title.
- [ ] A skip link is the first tab stop, appears on focus, and jumps to main content.
- [ ] Keyboard-only users can complete: create group, add equal expense, add exact-split expense, expand split details.
- [ ] Lighthouse accessibility score is ≥ 95 on the dashboard and a group page (report before/after).
- [ ] No new contrast failures on text or essential UI boundaries in light mode.
- [ ] `npm run build` passes and existing tests still pass.

## Hints

- A minimal focus trap is ~25 lines: listen for `keydown` Tab, collect focusable elements inside the dialog (`a[href]`, `button:not([disabled])`, `input:not([disabled])`, `select`, `textarea`, `[tabindex]:not([tabindex="-1"])`), and wrap focus at the ends.
- Store `document.activeElement` before focusing the dialog and call `.focus()` on it during cleanup. Be careful: the cleanup must read the saved element, not `document.activeElement` at cleanup time.
- Coordinate with the expense-form accessibility issue if both are open — don't duplicate work; split scope in the comments.

## Out of scope

- Dark mode contrast (tracked with the dark mode issue).
- Screen-reader testing on every OS/browser combination; report what you actually tested.
- Adding automated accessibility tests (fine as a follow-up suggestion, not required here).
