# Add tags to transactions and filter by tag

**Area:** backend + frontend · **Difficulty:** intermediate

## Context

Categories answer “what kind of spend was this?” (one per transaction). They cannot answer cross-cutting questions like “how much did the Goa trip cost?”, “how much did I split with friends?” or “which of these were work expenses?”. Free-form **tags** solve that: a transaction can carry a few short labels, and the Transactions page can filter by one.

## Current behaviour

- `transactions` stores `type`, `title`, `amount_paise`, `category`, `occurred_on`, `notes`, `created_at`.
- Free-text search (`q`) matches title, notes and category with `LIKE` (wildcards escaped) and is debounced on the Transactions page; the page syncs `month`, `type`, `category` and `q` to the URL.
- The transaction form has amount, date, title, category, notes (max 300 chars).
- Nothing else mentions tags.

## Scope

- **Database:** normalise tags — e.g. `tags (id, name UNIQUE COLLATE NOCASE, created_at)` and `transaction_tags (transaction_id REFERENCES transactions(id) ON DELETE CASCADE, tag_id REFERENCES tags(id) ON DELETE CASCADE, PRIMARY KEY (transaction_id, tag_id))`. Add indexes needed for filtering by tag. Clean up orphaned tags when the last transaction using them is deleted or untagged (or leave them for the autocomplete list — decide and document).
- **API:**
  - Accept `tags: string[]` (or a comma-separated string — pick one, document it) on `POST /api/transactions` and `PATCH /api/transactions/:id`. Each tag: trimmed, 1–24 chars, letters/numbers/spaces/hyphens (define the rule), deduplicated case-insensitively, max 8 per transaction, no leading `#` stored.
  - Return `tags: string[]` on every transaction in list responses and create/update responses.
  - `GET /api/transactions?tag=<name>` filters to transactions carrying that tag (combine with all existing filters; case-insensitive match). Validate clearly.
  - `GET /api/tags` → list of tags with transaction counts (for autocomplete and the filter dropdown), newest/most-used first.
  - Optionally include `tags` in the summary response (e.g. top tags) only if you find a clean use for it on the UI — not required.
- **Frontend:**
  - Transaction form: a tag input with existing-tag suggestions (type + Enter/comma adds a chip, Backspace removes the last chip, click a suggestion to toggle), respecting the max tag count and showing validation errors in the existing pattern. Edit mode pre-fills current tags.
  - Transaction list: render small tag chips (max 2–3 visible + “+N”) beside or under the title; keep stacked mobile rows tidy.
  - Transactions page: a tag filter (a select next to category is simplest, or clicking a tag chip on a row sets it), synced to the URL as `?tag=...`, included in “Clear filters” and in the result count.
  - Debounce is not needed for tags (they are discrete choices).
- Update README (schema, request/response fields, new endpoints, filter param) and add server tests: create/update with tags, normalisation and limits, invalid tags, delete transaction cascades join rows, filter by tag combined with other filters, `GET /api/tags` counts.

## Acceptance criteria

- [ ] Creating a transaction with tags `["goa-trip", "friends"]` returns them trimmed and on the list response.
- [ ] Editing a transaction can add and remove tags without disturbing others.
- [ ] Filtering by tag combines with month, type, category and search; `Clear filters` resets it; URL reflects `?tag=`.
- [ ] Deleting a transaction removes its join rows (and does not break `GET /api/tags`).
- [ ] Invalid input (empty tag, too long, too many, bad characters, non-array when an array is expected) returns specific `400` messages.
- [ ] Tag chips are readable and operable by keyboard; the tag input in the modal is labelled and its errors are announced.
- [ ] CSV export (if present) includes a `Tags` column joined by `;` — note this in the PR if the export issue has already landed; otherwise mention it as a follow-up.
- [ ] `npm test` and `npm run build` pass; README updated.

## Hints

- Keep tag normalisation in one server helper (for `buildInput`, `listTransactions` and the `tag` filter) so casing and trimming stay consistent.
- SQLite `LIKE` is case-insensitive only for ASCII by default; prefer `COLLATE NOCASE` on the tag name and compare with `=` for exact tag matching.
- For the chip input, plain React state with `onKeyDown` for Enter/Backspace is enough — no library needed. Do not add dependencies without discussing in the issue.
- The chip input lives inside a `<form>`; make sure Enter adds a chip rather than submitting the form.

## Out of scope

- Nested tags, tag colours or tag management pages.
- Replacing categories with tags.
- Multi-tag boolean filters (AND/OR across several tags).
