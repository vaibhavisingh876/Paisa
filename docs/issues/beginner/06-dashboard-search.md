## Summary

Add a quick search box to the dashboard so people with lots of groups can filter them instantly by group name, description, or member name.

## Current state

[`client/src/pages/DashboardPage.jsx`](../../../client/src/pages/DashboardPage.jsx) loads all groups once and renders them in a grid, newest first. There is no search or filter UI.

## What to build

1. Add a search input above the groups grid (below the stats row, aligned with the "Groups" section heading). Use `type="search"`, a visible `<label>` (or visually hidden label + placeholder), and a clear ("×") button that appears when there is text. Add a search icon if you like.
2. Filter **client-side** over the already-loaded groups:
   - match case-insensitively and accent-insensitively (use `toLowerCase()` at minimum) against group `name`, `description`, and every member's `name`;
   - trim the query; support multi-word queries gracefully (e.g. every word must match somewhere in the group's searchable text — document your choice);
   - filtering should feel instant (no debounce needed for local data).
3. **Empty results state:** when groups exist but nothing matches, show a dedicated state ("No groups match "goa"") with a "Clear search" button — distinct from the "no groups at all" empty state.
4. Keep the group count pill in sync with what is displayed (e.g. "2 of 5" or show filtered count). Do not filter the stats cards — those summarise the whole workspace; make that clear if helpful.
5. Accessible details: announce result count changes (`aria-live="polite"`), label the clear button, allow pressing Escape to clear the search.

## Acceptance criteria

- [ ] Typing in the search box filters group cards in real time on the dashboard.
- [ ] Searching matches group name, description, and member names, case-insensitively.
- [ ] A clear button resets the search and refocuses the input.
- [ ] A distinct "no matching groups" state appears when nothing matches, with a working "Clear search" action.
- [ ] The count indicator reflects filtered vs. total groups accurately.
- [ ] Keyboard-only usage works, including Escape to clear.
- [ ] With zero groups in the database, the original empty state still shows (search box can be hidden or disabled — your call, explain briefly).
- [ ] `npm run build` passes.

## Hints

- Keep the search query in component state (`useState`) and derive `filteredGroups` with `useMemo`.
- The `members` array on each group already contains `{ id, name, avatarColor }`.
- If you want the query to survive navigation/refresh, syncing it to the URL (`?q=`) is a nice bonus — optional, not required.

## Out of scope

- Server-side search endpoints or pagination.
- Filtering by category/date/total (different issue, group page only).
- Changing the sort order of groups.
