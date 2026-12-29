## Summary

Add search, category/payer filters, and sorting to the group's expense list so large groups stay easy to navigate.

## Current state

- `GroupPage.jsx` renders every expense from `group.expenses` (already sorted `spent_on DESC, id DESC` by the API) via `ExpenseList.jsx`.
- There are no filter or sort controls.
- Balances, total spend, and settle-up suggestions are computed server-side from **all** expenses and must stay that way regardless of what the list shows.

## What to build (client-side is fine for this issue)

Add a filter toolbar inside the Expenses card between the card header and the list, containing:

1. **Text search** — filters by expense `title` and `notes` (case-insensitive, trimmed; multi-word behaviour is your choice — document it).
2. **Category filter** — a `<select>` with "All categories" plus the categories present in the group (or all known categories; either is fine, but don't show empty options if avoidable).
3. **Paid by filter** — a `<select>` with "Anyone" plus the group's members; matches `expense.paidBy`.
4. **Sort** — a `<select>` with "Newest first" (default), "Oldest first", "Highest amount", "Lowest amount".
5. **Results summary & reset** — e.g. "Showing 3 of 8 expenses" when any filter/sort differs from default, plus a "Clear filters" button that resets search, category, and payer (sorting can reset too).

Filtered-to-empty state: when filters match nothing, show a dedicated inline state ("No expenses match your filters") with a "Clear filters" action — different from the group's real "No expenses yet" state.

Behaviour details:

- Filtering/sorting happens client-side over `group.expenses` with `useMemo` (no extra API calls needed).
- The toolbar should not affect the balances, totals, or settle-up suggestions.
- Reset filters if the user navigates to a different group.
- Design for mobile: the toolbar can stack or wrap into 1–2 columns; labels must remain associated with controls (`<label htmlFor>` or visually hidden labels). Add aria-live polite to the results summary so screen readers hear the count change.
- Keep the existing "expand to see split breakdown" behaviour working on filtered rows.

## Acceptance criteria

- [ ] Search matches titles and notes, case-insensitively.
- [ ] Category and payer filters work individually and in combination with search.
- [ ] All four sort options order the list correctly (amount sorts compare `amountPaise` numerically, not formatted strings).
- [ ] The results summary updates accurately and a "Clear filters" action restores the full list.
- [ ] A filtered-empty state with "Clear filters" appears when nothing matches; the real empty-group state is unchanged.
- [ ] Balances, total spend in the header, and settle-up suggestions are identical before and after filtering.
- [ ] Controls are labelled, keyboard accessible, and look right on mobile widths.
- [ ] `npm run build` passes; no server changes required for this approach.

## Hints

- Keep filter state in `GroupPage.jsx` or a new `ExpenseFilters.jsx` component (preferred for tidiness) and pass the derived list to `ExpenseList`.
- When comparing text, `toLowerCase()` both sides; trim the query.
- You can build the category options from `CATEGORIES` in `constants.js` or derive them from `group.expenses`; deriving from data avoids dead options.

## Out of scope

- Server-side filtering, search endpoints, or pagination of expenses (a separate pagination issue handles large lists).
- Date-range filters and saved filter presets (nice follow-ups, not required).
- Affecting analytics — the insights panel, like balances, must always use all expenses.
