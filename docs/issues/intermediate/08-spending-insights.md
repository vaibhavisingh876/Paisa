## Summary

Add a "Spending insights" panel to the group page with a visual category breakdown and key stats, computed from all expenses in the group.

## Current state

The group page shows a flat expense list, balances, and settle-up suggestions. There is no summary of *where* the money went. All the data needed is already in `group.expenses` (category, amount, payer, date). No chart library is installed — and none is needed.

## What to build

Add an insights section to the group page (e.g. a card in the main column above or below the Expenses card, or inside the existing layout — pick what looks best and keeps the page clean on mobile).

### Content

1. **Category breakdown**
   - Total spend per category, sorted highest → lowest, with the percentage share of the group total.
   - Horizontal bars (pure CSS widths or inline SVG) proportional to the category total, with the amount and percentage shown as text next to/inside each row.
   - Consistent colours per category (define soft/strong tokens in `styles.css`; if the category-badges issue has merged, reuse its metadata map instead of duplicating).
2. **Key stats** (small stat tiles or a definition list):
   - Largest expense: title, amount, and who paid.
   - Average expense: total ÷ number of expenses (rounded to paise, formatted with `formatINR`).
   - Top payer: member who paid the most in total, with amount (ties handled deterministically).
   - Most expensive category.
3. **Optional extra** (only if it stays clean): a per-member "paid vs share" mini comparison.

### Behaviour & accessibility

- Always compute from **all** expenses in the group (`group.expenses` from the group detail response) — never from a filtered or paginated subset.
- If the group has no expenses, either hide the panel or render a small friendly placeholder ("Add expenses to see spending insights") — don't render empty bars or `NaN` percentages.
- Bars are decorative; each row must still expose the category name, amount, and percentage as real text (and the chart container can be `aria-hidden` or labelled appropriately). Amounts use `formatINR`; use `font-variant-numeric: tabular-nums`.
- Work on mobile widths (bars/rows must not overflow), respect reduced motion if you add any bar animation, and support the dark theme if it exists (use CSS variables).
- Keep the calculation logic in a pure helper (e.g. `client/src/utils/insights.js`) so it is easy to read and test later.

## Acceptance criteria

- [ ] Category breakdown shows every category present in the group, sorted descending by total, with correct amounts and percentages (percentages may be rounded to 1 decimal; verify they visually sum to ~100%).
- [ ] Key stats are correct for the three demo groups — double-check "Goa Trip 2026" (8 expenses, total ₹20,120; largest expense "Beachside villa (2 nights)" ₹9,600 paid by Kabir; top payer Kabir ₹10,200) and "Flat 402 — Monthly Bills".
- [ ] Empty groups show no broken/empty chart.
- [ ] Insights do not change when filters are applied elsewhere on the page.
- [ ] Panel is keyboard/screen-reader friendly (text values present, meaningful headings) and responsive.
- [ ] Styling uses existing/added CSS variables (works in light mode; dark mode compatible if available).
- [ ] `npm run build` passes.

## Hints

- Derive data by reducing `group.expenses` into a `Map` keyed by category; then sort entries by total descending.
- Watch out for `total === 0` when dividing for percentages or averages.
- For a nice visual, give each bar a track (`var(--surface-strong)`) and fill (`category colour`) with min-width 2px so tiny categories remain visible.

## Out of scope

- A charting library (Chart.js, Recharts, etc.) or pie/donut canvas charts.
- Server-side analytics endpoints (client-side computation is fine at this scale).
- Monthly trends / time-series charts (a good follow-up idea).
- Exporting insights (CSV export is a separate issue).
