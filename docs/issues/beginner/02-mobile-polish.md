## Summary

Audit SplitEase on small screens and polish the mobile experience so every flow feels first-class on a phone.

## Current state

The layout already collapses at 960px and 720px breakpoints, but it has not had a dedicated mobile pass. Real flows (dashboard cards, group header, expense rows with long titles, the two-column balances/settle-up sidebar, the expense modal with exact split inputs, and the member picker) all need checking at narrow widths.

## What to build

1. **Audit first.** Open the app in your browser's device toolbar and test at **320px, 360px, 390px, 768px, and a landscape phone (e.g. 740×360)**. Cover:
   - Dashboard: heading + "New group" button, stat cards, group cards, long group names.
   - Group page: header with avatar stack + title + total, expense items with a long title and notes, expanded split breakdown, balances and settle-up cards.
   - Both modals: scrolling when the keyboard opens / content is taller than the viewport, the close button, member chips grid, exact split rows, segmented control, footer action buttons.
2. **Fix real issues you find**, such as cramped tap targets, text wrapping awkwardly, horizontal overflow, tiny controls, or modals that are hard to dismiss. Document what you found and fixed in the PR description.
3. **Touch ergonomics:** interactive controls (buttons, check rows, segmented buttons, inputs, expandable expense summaries) should have a comfortable tap area — aim for ~44px minimum height — and appropriate spacing so nothing is accidentally tapped.
4. **Sticky actions on phones (optional but nice):** consider making the primary "Add expense" action easy to reach once the expense list is long.
5. Keep desktop (≥ 1024px) unchanged in spirit — no regressions to the two-column layout.

## Acceptance criteria

- [ ] No horizontal scrolling on any page or modal at 320px width.
- [ ] All primary flows complete on a 360px-wide screen without pinch-zoom: create group, add equal expense, add exact-split expense, read balances, read settle-up suggestions.
- [ ] Modals remain fully usable and scrollable on short landscape screens; close button and actions are always reachable.
- [ ] Tap targets and spacing feel comfortable; no text overlaps or gets clipped.
- [ ] Long titles, descriptions, names, and large rupee amounts wrap or truncate gracefully.
- [ ] `npm run build` passes and desktop layout is visually unchanged.

## Hints

- Existing breakpoints live at the bottom of `client/src/styles.css` (`@media (max-width: 960px)` and `720px`).
- Chrome DevTools → Toggle device toolbar lets you set exact widths and simulate touch.
- Use `.expense-item`, `.settlement-row`, `.split-row`, `.member-chip`, and `.modal` as starting points for inspection.
- If you change shared components, test the dashboard, group page, and modals together.

## Out of scope

- A complete visual redesign or new components unrelated to responsiveness.
- Native/PWA features (offline mode, install prompts).
