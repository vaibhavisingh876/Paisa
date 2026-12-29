## Summary

Let people rename a group, edit its description, add new members, and remove members safely — with clear rules that protect expense history.

## Current state

- Groups are created via `POST /api/groups` and never modified afterwards.
- There is no `PATCH /api/groups/:id`, no membership endpoints, and no settings UI.
- `group_members` is a simple join table (`group_id`, `user_id`, `joined_at`).

## What to build

### API

1. **`PATCH /api/groups/:id`** — update `name` and/or `description` with the same validation as `createGroup` (name required if present, trimmed, ≤ 80 chars; description ≤ 240 chars). Return the updated `GET /api/groups/:id` detail shape. `404` for unknown groups.
2. **`POST /api/groups/:id/members`** with `{ userId }` — add an existing user to the group (`201`). Reject with `400` if the user does not exist or is already a member, with a message that says which. Past expenses are not changed; the new member simply participates in future expenses.
3. **`DELETE /api/groups/:id/members/:userId`** — remove a member (`204`). Rules (return `400` with a clear message when violated):
   - the group must keep at least **2 members**;
   - a member who appears in any expense (as payer or in `expense_splits`) **cannot be removed** — their history is part of the group's balances. Message: explain they have expense history and suggest keeping them in the group. (If recorded settlements exist from another issue, apply the same rule to them.)
   - unknown group/member → `404`.
4. Mount these on the existing `/api/groups` router/service (`routes/groups.js`, `services/groups.js`). Keep validation server-side and use transactions where more than one row changes.

### UI

- Add a **"Group settings"** (or "Manage group") button in the group page header, with a settings/gear icon, opening a new `GroupSettingsModal` (reuse `Modal.jsx`):
  - **Details section:** name + description inputs with Save button, validation errors, and a success state (modal can stay open or close + refresh).
  - **Members section:** list current members with avatars; each removable member has a "Remove" button with confirmation inline or in a small confirm step. Members who cannot be removed (have expense history, or removal would leave fewer than 2 people) should show a disabled button with an explanation — or hide the button and show a short note like "Has expense history". Don't rely on a tooltip alone for touch users.
  - **Add member section:** a `<select>` listing users who are not yet members, plus an "Add" button; disable when everyone is already in the group. After adding, the new member should appear in the list immediately.
- Refresh the group after every successful change so the header (name, description, avatar stack, member count) updates. Keep the modal usable on mobile and with a keyboard.
- Consider a confirmation step for destructive edits like renaming? Not required — but removing a member should be deliberate (confirmation or an explicit second click).

### Tests

Add smoke tests for: rename/description update (and validation), adding a member (duplicate rejected), removing a member with no expenses, blocking removal of a member with expenses, blocking removal that would leave fewer than 2 members.

## Acceptance criteria

- [ ] Renaming the group and editing the description persists after reload and updates the header, dashboard card, and page title area.
- [ ] New members can be added; they immediately appear in the balances panel (with ₹0) and are selectable as payer/participant in new expenses.
- [ ] Members with any expense history cannot be removed; the attempt returns `400` with a clear message and the UI explains why the button is unavailable.
- [ ] Removing a member with no history works when at least 2 members would remain; with exactly 2 members, removal is blocked.
- [ ] Server errors are shown in the modal; loading/disabled states prevent double submits.
- [ ] README API table documents the new endpoints.
- [ ] Smoke tests added; `npm test` and `npm run build` pass.

## Hints

- For the "has expense history" check, query `expenses` (`paid_by`) and `expense_splits` joined through `expenses` by `group_id` + `user_id`; `EXISTS` subqueries are fine at this scale.
- Return the canonical `getGroupDetail(db, groupId)` from mutations (except `204` delete) so the client can refresh from the response if you want to avoid an extra request.
- `users` for the "add member" dropdown are already available via `GET /api/users`; filter out current members client-side.

## Out of scope

- Deleting/archiving whole groups.
- Invitations by email or join links.
- Per-group roles/permissions (admin vs member) — that belongs with authentication.
