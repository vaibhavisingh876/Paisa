## Summary

Replace plain loading text with polished skeleton/loading states and make empty and error states helpful, consistent, and accessible.

## Current state

- Dashboard: while fetching, it shows a bare `<p>Loading your groups…</p>`; errors show an inline banner with a "Try again" button; an empty account shows a basic dashed state card.
- Group page: shows a bare `<p>Loading group…</p>`; "not found" and error states exist as simple cards/banners; an empty group shows a small inline card.
- 404 page uses the same `.state-card` style.
- There are no skeletons, no `aria-busy`/`role="status"` on loading regions, and empty/error states have no visual personality.

## What to build

1. **Loading skeletons** for the dashboard (stat cards + 3–6 placeholder group cards) and the group page (header placeholder, a few expense row placeholders, sidebar card placeholders). Build one reusable `Skeleton`/`SkeletonGroup`-style component (e.g. `client/src/components/Skeleton.jsx`) and a shimmer/pulse animation that respects `prefers-reduced-motion`.
2. **Accessible loading announcements:** loading containers should expose `role="status"` and `aria-busy="true"` (or include visually hidden "Loading…" text) so assistive tech users know data is on its way.
3. **Polished empty states:**
   - Dashboard with zero groups — friendly copy, icon/illustration, primary CTA to create the first group.
   - Group with zero expenses — explain what happens next (balances appear once an expense is added) and keep the "Add the first expense" CTA.
   - (Optional stretch) a distinct "no results" pattern if you also implement dashboard search — only if that issue is already merged.
4. **Better error states:** keep the retry button, include a short human sentence about what failed (e.g. API unreachable vs. server error), keep `role="alert"`, and make the "group not found" and 404 states visually consistent.
5. Replace the raw loading paragraphs in `DashboardPage.jsx` and `GroupPage.jsx` with the new components.

## Acceptance criteria

- [ ] Dashboard and group page show skeleton placeholders instead of bare text while fetching (test with browser network throttling on "Slow 3G").
- [ ] Loading regions announce themselves to screen readers (`role="status"` / `aria-busy`), and error banners still use `role="alert"`.
- [ ] Skeletons roughly match the final layout (no big layout jump when content arrives).
- [ ] Empty states exist for: no groups, a group with no expenses, and group not found / 404.
- [ ] Animation is disabled or reduced under `prefers-reduced-motion: reduce`.
- [ ] Error states have a working retry action (can test by stopping the API server and clicking Try again).
- [ ] `npm run build` passes.

## Hints

- You can simulate an empty account by deleting all groups in the SQLite DB or calling the API in devtools, then refreshing. Remember `npm run seed` restores demo data.
- Keep skeleton shapes simple: rounded rectangles using `var(--surface-strong)`.
- Reuse `.state-card` and extend it rather than inventing many new patterns.

## Out of scope

- Toast notifications, global error boundaries, or offline support.
- Changing API error response shapes.
