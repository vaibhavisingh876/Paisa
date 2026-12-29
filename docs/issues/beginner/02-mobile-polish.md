# Polish phone and tablet edge cases

**Area:** frontend · **Difficulty:** beginner

## Context

Paisa is already responsive: the midnight header bar scales down cleanly on phones, the foreground sheet stacks into one column at ≤ 960px, a floating coral `+` FAB appears on mobile at ≤ 720px, and filters wrap neatly on narrow screens. The base is solid — this task is a careful **audit pass** to find and fix what is still rough on unusual phones, tablets and orientations.

## Current behaviour

- Breakpoints exist at 960 / 720 / 430px in `client/src/styles.css`.
- On a 320px-wide screen verify the spiral chart sizing, top pill navigation, and category labels inside the add-transaction modal.
- In landscape on a short phone (e.g. 667 × 375) check that the modal form body scrolls while the footer stays reachable.
- The icon-only row actions (`.icon-btn-sm`) are 30px — smaller than the 44px touch guidance on touch devices.
- The toast region sits above the floating mobile `+` button; verify it never covers the primary action or overlaps the home indicator (`env(safe-area-inset-bottom)`).
- Nothing in the app has been checked on very wide windows (≥ 1600px), at 200% browser zoom, or with Android/iOS on-screen keyboards open.

## Scope

- Walk through Overview, Transactions, Budgets, the add/edit sheet, the delete confirm dialog, the empty/error states and the 404 page at: 320px, 360px, 390px, 430px, landscape phone (e.g. 740 × 360), 768px tablet, 1024px, 1440px and 1920px.
- Fix any horizontal overflow, clipped text, overlapping fixed elements (sticky top bar, floating `+` FAB, toasts), or unreachable controls you find.
- Fix narrow-screen label clipping in the transaction modal and spending ring.
- Make sure row action buttons on touch widths are comfortable to tap (≥ 40–44px hit area) without making rows feel bloated.
- Check that focus rings and hover styles are not hidden under the sticky top bar when the page scrolls, and that the floating `+` button does not cover the last item of a long list.
- Confirm no layout shift when the on-screen keyboard opens on the amount input (`dvh` units, `visualViewport` if needed).

## Acceptance criteria

- [ ] No horizontal scrolling at any width from 320px to 1920px on any page.
- [ ] Category names in the transaction sheet are fully readable at 320px.
- [ ] No element is clipped, overlapped or unreachable at 200% zoom or in landscape on a short viewport.
- [ ] Row actions are easy to tap in stacked mode and still look aligned on desktop.
- [ ] Findings and fixes are summarised in the PR (list any issue that was found and left for a separate follow-up).
- [ ] `npm run build` passes; no regressions to the desktop layouts.

## Hints

- Browser devtools device toolbar plus the responsive mode is enough; test real keyboard behaviour on at least one phone if you can.
- Prefer tightening existing breakpoints over adding new ones. Media queries are grouped at the bottom of `client/src/styles.css`.
- If a fix needs a structural change (for example extra markup around a label), keep it minimal.

## Out of scope

- Visual redesign or changing the design tokens.
- Adding new features such as a pull-to-refresh or swipe gestures.
- Dark mode (separate beginner issue).
