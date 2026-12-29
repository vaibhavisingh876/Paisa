## Summary

Add paginated access to group expenses ("Load more") so groups with hundreds of expenses don't fetch and render everything at once.

## Current state

- `GET /api/groups/:id` returns the group with **every** expense embedded, plus members, balances, and settlement suggestions.
- The group page renders all expenses in one long list.
- At the current demo scale (≤ 10 expenses per group) this is fine, but it does not scale and is a good exercise in API design.

## What to build

### Server

1. Add a dedicated paginated endpoint: **`GET /api/groups/:id/expenses?limit=10&offset=0`**
   - `limit`: integer, default `10`, allowed range `1–50`; invalid values → `400` with a clear message (or clamp and document — prefer explicit `400`).
   - `offset`: integer ≥ 0, default `0`.
   - Deterministic ordering matching today: `spent_on DESC, id DESC`.
   - Response shape: `{ "items": [ ...expense objects identical to those inside GET /api/groups/:id... ], "total": <int>, "limit": <int>, "offset": <int>, "hasMore": <boolean> }`.
   - `404` for unknown groups, `404` for malformed ids (consistent with the existing group route).
   - Reuse the same row-to-object assembly as `getGroupDetail` (extract a helper like `getGroupExpenses(db, groupId, { limit, offset })` so shapes cannot drift).
2. **Keep `GET /api/groups/:id` backward compatible** — balances, settlements, and totals still need all expenses server-side. It is fine for the group detail response to keep returning all expenses (they are needed for balances anyway), or to keep the field for compatibility. Do not break existing consumers.
3. Add smoke tests: default page size, custom `limit`/`offset` slicing (verify no overlaps or gaps across pages and correct `hasMore`), invalid limit/offset → `400`, unknown group → `404`, order is newest-first.

### Client

1. In `GroupPage.jsx`, keep loading group detail (for header, balances, suggestions, total spend) but drive the expense list from the paginated endpoint:
   - On initial load, fetch `GET /api/groups/:id/expenses?limit=10&offset=0` and store `items`, `total`, `hasMore`.
   - Show a **"Load more"** button under the list when `hasMore` is true, with a "Loading…" state and disabled while fetching; append the next page (`offset = current items length`).
   - Show "Showing X of Y expenses" near the list header.
   - When the list is empty (`total === 0`), show the existing "No expenses yet" state.
2. After adding (or editing/deleting, if those features exist) an expense, reload both the group detail **and** the first page of expenses so the new item appears at the top and counts stay in sync.
3. Handle load-more errors inline (e.g. small error text + "Retry") without wiping the already-loaded items.
4. If the client-side filter/sort toolbar from the other issue exists, decide and document how it interacts with pagination (filtering/sorting applies to loaded items; mention that in a small note next to the summary). Do not block this issue on it.

## Acceptance criteria

- [ ] `GET /api/groups/:id/expenses` supports `limit`/`offset`, returns the documented shape, and validates inputs (`400`) and missing groups (`404`).
- [ ] Walking pages with `limit=3` over the demo "Goa Trip 2026" group returns all 8 expenses exactly once, newest first, with correct `hasMore`/`total`.
- [ ] Group page shows 10 expenses initially, and a "Load more" button that appends the next page until everything is loaded.
- [ ] Counts ("Showing X of Y") stay accurate after loading more and after adding a new expense.
- [ ] Load-more failure shows a retryable inline error without losing loaded items.
- [ ] Smoke tests added; `npm test` and `npm run build` pass.
- [ ] README API table documents the new endpoint and query parameters.

## Hints

- To test with more data, temporarily add several expenses in a demo group via the UI/API, or insert a few rows with a script; reset afterwards with `npm run seed`.
- `items.length < limit` or `offset + items.length >= total` both help compute `hasMore`; `offset + items.length < total` is the most direct.
- Keep the existing `ExpenseList` component unchanged — just pass it the loaded items.

## Out of scope

- Cursor-based pagination, infinite scroll via IntersectionObserver (a nice follow-up), or virtualised lists.
- Server-side filtering/sorting parameters (filters remain client-side unless separately agreed).
- Paginating groups on the dashboard.
