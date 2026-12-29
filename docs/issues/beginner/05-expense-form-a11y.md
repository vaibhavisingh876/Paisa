## Summary

Make the add-expense form's validation and error handling genuinely accessible and pleasant: field-level ARIA wiring, focus management, and helpful inline feedback.

## Current state

The form in [`client/src/components/ExpenseModal.jsx`](../../../client/src/components/ExpenseModal.jsx) already validates:

- title, amount, payer and date;
- equal mode: at least one participant selected;
- exact mode: per-row invalid amounts and "must add up to the total" with a live allocated/remaining status.

**But:** errors are plain `<p class="field-error">` paragraphs that are not programmatically linked to their inputs (`aria-invalid`, `aria-describedby` are missing), focus stays on the submit button after a failed submit, there is no error summary for screen readers, and exact-split row inputs have no `aria-invalid`. Length limits exist on inputs but there is no character counter or remaining-length hint, and switching split modes clears errors visually but not always from assistive tech state.

## What to build

1. **Wire errors to fields:**
   - Add stable ids to error messages and set `aria-invalid="true"` + `aria-describedby` pointing at the error on each invalid control (title, amount, payer if applicable, date, exact-split row inputs, participant checkbox group).
   - Give the equal-split participant list a `<fieldset>`/`<legend>` or `role="group"` with `aria-describedby` for its error.
2. **Focus management on submit failure:**
   - When validation fails, move focus to the first invalid control (or the error summary) so keyboard and screen-reader users land on the problem.
   - Keep the user's entered values intact.
3. **Live announcements:**
   - Add a visually hidden `role="alert"` / `aria-live="assertive"` summary listing how many fields need attention (only after a submit attempt, not while typing).
   - Announce server-side submission errors (the existing top banner) reliably.
4. **Exact-split ergonomics:**
   - Keep the live "Allocated ₹X of ₹Y · ₹Z left to allocate" status visible and associate it with the split rows (`aria-live="polite"` on the status is fine as long as it doesn't read on every keystroke excessively — consider `aria-live="polite"` with a debounced or summarized message; explain your choice in the PR).
5. **Small UX extras:**
   - Add character counters for the title (max 100) and notes (max 500), e.g. "42 / 500", with `aria-live="off"` (decorative) or appropriate labelling.
   - Make sure the "Add expense" button shows a clear loading state and cannot double-submit.
   - Keep focus visible on all controls (don't remove outlines).

## Acceptance criteria

- [ ] Every validation error is announced and linked to its field via `aria-invalid` and `aria-describedby`.
- [ ] Submitting an empty form moves focus to the first invalid field (Title).
- [ ] Exact-split row errors set `aria-invalid` on that row's amount input and reference the row's error text.
- [ ] A screen-reader-only error summary appears after a failed submit and names the problem areas.
- [ ] Server errors (e.g. stop the API and submit) are announced via the alert banner.
- [ ] Character counters appear for title and notes and do not interfere with screen readers.
- [ ] Manual keyboard-only completion of the form works cleanly (Tab, Shift+Tab, Space, Enter, Escape).
- [ ] `npm run build` passes; existing success flow still creates expenses in both split modes.

## Hints

- Test with a screen reader if you can (NVDA + Chrome on Windows, VoiceOver on macOS) or Chrome DevTools → Accessibility pane → check computed names/descriptions.
- The modal shell is in `client/src/components/Modal.jsx`; modal-level focus trapping is tracked separately in the accessibility pass issue, so don't duplicate it here.
- Keep error messages short, human, and free of jargon.

## Out of scope

- Changing server-side validation rules (unless you find a real bug — report it separately).
- Rewriting the modal component or adding a form library.
