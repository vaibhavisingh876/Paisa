# Speed up transaction entry with keyboard shortcuts

**Area:** frontend · **Difficulty:** beginner · **Good first issue**

## Context

Adding transactions is the thing a Paisa user does most often, and today it always takes the same number of clicks and keystrokes: click **Add transaction**, pick Income or Expense with the mouse (or tab through the category grid), type, and press **Add transaction**. The form is accessible — labels, `aria-invalid`, focus-to-first-error, Tab trap in the modal and Escape-to-close are already in place — so this issue is purely about making repeated entry faster for keyboard users.

## Current behaviour

- `client/src/components/TransactionModal.jsx` handles the add/edit form. Amount is autofocused via `data-autofocus`.
- There are no page-level shortcuts. Typing while a button is focused does nothing.
- Income/Expense is a pair of toggle buttons (`aria-pressed`); the category picker is a two-column grid of buttons where every tile is a separate tab stop.
- Submitting requires focusing the submit button or pressing Enter inside a text field; Enter inside the notes textarea adds a newline.
- The modal always opens with the default category (`Food & Dining` for expenses, `Salary` for income), even if the user just categorised five entries as `Transport`.

## Scope

Pick a small, discoverable set of shortcuts and document them in the UI:

- Global: `n` (or `a`) opens **Add transaction**, `/` focuses the Transactions search box (on the Transactions page), and shortcuts are ignored while focus is in an input, textarea, select or contenteditable element.
- Inside the form: `Ctrl/Cmd + Enter` submits from anywhere (including the notes textarea); `Ctrl/Cmd + I` switches between Expense and Income; `Escape` still closes.
- Arrow-key navigation inside the category grid: make it a single tab stop with Left/Right/Up/Down moving between tiles and Enter/Space selecting (roving `tabIndex`), or use proper radio-group semantics — either way, Tab must leave the group in one press.
- Remember the last used category *per type* in `localStorage` for new transactions and preselect it the next time the modal opens (editing an existing transaction still uses its saved category). Fall back to the defaults if the stored value no longer exists.
- Show a small “Keyboard: Ctrl/⌘ + Enter to save” hint in the modal footer, and a `?` shortcut (optional) or a short line in the empty state / modal with the shortcuts.

## Acceptance criteria

- [ ] Shortcuts work on both Overview and Transactions, do not fire while typing in a field, and do not interfere with browser shortcuts or the date picker.
- [ ] `Ctrl/Cmd + Enter` saves a valid form and shows the usual validation focus/messages when invalid.
- [ ] The category grid can be driven entirely with arrow keys + Enter/Space and takes only one Tab stop.
- [ ] Last-used category per type is remembered across reloads; edit mode ignores it.
- [ ] Shortcut hints are visible somewhere discoverable and screen-reader friendly.
- [ ] `npm run build` passes and the full add → edit → delete flow still works with mouse only.

## Hints

- A single `useEffect` keydown listener in the page or modal components is enough; remember to clean it up.
- For roving tabindex, keep a ref to the selected tile and update `tabIndex` to `0` only for that tile.
- macOS shows “⌘” and Windows/Linux “Ctrl” — detect via `navigator.platform` or just write “Ctrl/⌘”.

## Out of scope

- Server-side changes (no new API fields).
- Command palette or configurable key bindings.
- Multi-entry / batch form.
