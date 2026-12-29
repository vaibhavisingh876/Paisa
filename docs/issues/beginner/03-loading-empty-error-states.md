# Extend loading, empty and error states to edge cases

**Area:** frontend · **Difficulty:** beginner

## Context

Paisa already has first-class loading skeletons, empty states and inline error cards on all three pages. This issue is about the **edge cases around them** that are still missing or slightly rough, so the app never shows a blank screen or a confusing half-state.

## Current behaviour

- Each page renders a skeleton while its first load is in flight and an inline `.error-state` with a Retry button when the API call fails.
- `client/src/pages/OverviewPage.jsx` and `TransactionsPage.jsx` load the whole page as one unit; after a failed load there is no top-level React error boundary, so an unexpected render error would blank the app.
- While a filter or month change is loading, lists get a faded `.is-refreshing` class but keep old counts, and a failed *re-fetch* (as opposed to first load) replaces the content with an error card.
- The Overview “Recent transactions” card has no error state of its own if the summary loaded but a later refresh fails.
- `EmptyState` and the error card are visual only — there is no `retry` state or message when the API is unreachable and the browser is offline.

## Scope

- Add a small **ErrorBoundary** around the routed page content (inside the app shell, so navigation still works) with a friendly recovery card: title, short explanation, “Reload” and “Back to overview” actions. Log the error to `console.error`.
- Make refresh failures friendlier: when a page already has data and a background refresh fails (filter change, month switch, retry), keep the stale content visible and show a compact inline notice/toast with Retry instead of wiping the screen.
- Improve the offline case: when the API cannot be reached, show a specific message (“Could not reach the Paisa API…”) with a Retry button, and keep it distinguishable from validation errors.
- Give the Overview recent-transactions card its own compact error/retry state if its data fails while the rest of the overview is fine (or document why a single page-level retry is sufficient).
- Make the Retry buttons keep keyboard focus in a sensible place and announce loading via `aria-busy` (already present on some containers — make it consistent).
- Double-check the copy on each state (short, calm, no exclamation marks) and that each empty state still offers the right next action.

## Acceptance criteria

- [ ] A thrown render error inside any page shows the recovery card instead of a white screen; “Back to overview” recovers the app without a full page reload where possible.
- [ ] A failed refresh over existing data does not erase what the user was looking at, and Retry recovers cleanly.
- [ ] An unreachable API shows a clear, specific message with a working Retry.
- [ ] Skeletons, `aria-busy`, empty states and error states exist consistently on Overview, Transactions and Budgets.
- [ ] The app can be tested by stopping the API (`npm run dev:client` only) and by mocking a failed request in devtools.
- [ ] `npm run build` passes.

## Hints

- Error boundaries must be class components (`componentDidCatch` / `getDerivedStateFromError`); everything else in the app is function components.
- `ApiError` in `client/src/api.js` already carries `status` (0 means the network request failed), which is handy for choosing the message.
- Check `useToast` for non-blocking failure notices.

## Out of scope

- Offline caching / service workers / PWA install.
- Retry queues or background sync.
- Changing the API error format.
