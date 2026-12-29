## Summary

Give each expense category its own recognisable icon and soft colour so expenses are scannable at a glance.

## Current state

- Categories are plain strings from `CATEGORIES` in `client/src/constants.js` (mirrored in `server/src/lib/constants.js`).
- In the expense list (`client/src/components/ExpenseList.jsx`), the category shows as a neutral tile containing the first letter (`.expense-cat`) and a neutral grey pill (`.category-pill`). Every category looks the same.
- The add-expense modal uses a plain `<select>` of category names.

## What to build

1. Create a shared category metadata map (for example `CATEGORY_META` in `client/src/constants.js`) covering all 8 categories — `Food`, `Travel`, `Stay`, `Utilities`, `Groceries`, `Entertainment`, `Shopping`, `Other`. Each entry should define:
   - an icon (inline SVG added to `Icons.jsx` is preferred over emoji for consistent rendering; keep them simple, 20×20),
   - a soft background token and a foreground token (or accessible colour pair) for its badge.
2. Use the metadata in `ExpenseList.jsx`:
   - the `.expense-cat` tile shows the category icon on its soft coloured background instead of a letter,
   - the `.category-pill` picks up the category colour (subtle tinted background + readable text), while still showing the category **name** as text.
3. Make the metadata reusable so other surfaces (for example a future filter bar or analytics panel) can import it.
4. Styling should live in `styles.css` (or tokens in `:root`), not hard-coded inside JSX where avoidable. Keep the existing neutral fallback for unknown categories.
5. The category `<select>` in the modal does not need icons (native selects render them inconsistently) — leave it as text.

## Acceptance criteria

- [ ] Each of the 8 categories has a distinct icon and tinted pill/tile that is easy to tell apart.
- [ ] Icons are decorative (`aria-hidden`) and the category name is still available as text for screen readers.
- [ ] Icon + text colours meet WCAG AA contrast (4.5:1) on the badge backgrounds.
- [ ] Unknown or missing categories fall back gracefully to the `Other` styling.
- [ ] Verify visually on the demo groups (Goa Trip 2026, Flat 402 — Monthly Bills); only expense lists render category badges today.
- [ ] `npm run build` passes.

## Hints

- Look at `.expense-cat`, `.category-pill`, and the `.stat-icon-*` classes in `styles.css` for an existing soft-colour pattern.
- Icon set in `client/src/components/Icons.jsx` already has a small wrapper `Icon` you can reuse.
- Avoid pure red/green pairs as the only differentiator between categories.

## Out of scope

- Server-side category validation changes (categories stay as they are).
- Adding new categories or custom user-defined categories.
- Category filtering/sorting (tracked as a separate intermediate issue).
