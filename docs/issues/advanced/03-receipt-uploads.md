# Attach receipt images to transactions

**Area:** backend + frontend + security · **Difficulty:** advanced

## Context

When a payment is questioned later — a warranty claim, a reimbursement, a shared bill — the receipt is the proof. Paisa stores only text notes. A receipt attachment lets a user attach one or more small photos/PDFs to a transaction and view or remove them later, stored locally alongside the SQLite database (no cloud storage).

## Current behaviour

- The server has only JSON endpoints; `express.json({ limit: '100kb' })` is the sole body parser. There is no file upload handling and no `uploads/` folder.
- Transactions are created/updated through `TransactionModal` and listed in `TransactionList`; deleting a transaction hard-deletes the row (`DELETE /api/transactions/:id`).
- No static file serving exists in Express (the client is served by Vite in development).
- `.gitignore` ignores `server/data/*.db*` only; there is no rule for uploaded files.

## Scope

### Storage & schema
- Store files under a dedicated directory (e.g. `server/data/receipts/`, configurable like `DB_FILE`, e.g. `UPLOAD_DIR`), **never** inside `client/` or git. Add the folder to `.gitignore` and create it on demand.
- Table `receipts`: `id`, `transaction_id REFERENCES transactions(id) ON DELETE CASCADE`, `original_name`, `stored_name` (random, e.g. UUID/hex + extension derived from the sniffed type), `mime_type`, `size_bytes`, `created_at`. Index on `transaction_id`.
- On transaction deletion, delete the DB rows (cascade) **and** the files on disk (service-level cleanup, including orphan cleanup if a file write fails).

### API
- Choose an upload transport: (a) a raw body route `POST /api/transactions/:id/receipts` with `Content-Type: image/jpeg|image/png|image/webp|application/pdf` and `express.raw({ type: [...], limit: '3mb' })`, or (b) multipart via a small dependency you justify. Option (a) keeps zero new runtime dependencies — recommended.
- Limits: max 3 MB per file (server-enforced, returning a clear `413`/`400` message), allowed types **JPEG, PNG, WebP, PDF only**, max 3 receipts per transaction. **Verify file contents by magic bytes** — never trust the client-supplied `Content-Type` or filename extension. Reject SVG and HTML.
- `GET /api/transactions/:id/receipts` → metadata list (not file bytes) included in the transaction list/patch responses if convenient.
- `GET /api/receipts/:receiptId` → streams the file with the stored safe `Content-Type`, `Content-Length`, `Content-Disposition: inline; filename="..."` (sanitised filename), `X-Content-Type-Options: nosniff`, and `Cache-Control: private, max-age=...`. Must never allow path traversal — look up by id in the DB and resolve the stored filename inside the receipts directory.
- `DELETE /api/receipts/:receiptId` → 204, removes DB row and file.
- Validation: `404 Transaction not found.` / `404 Receipt not found.` for bad or unknown ids, byte limit, count limit, type rejection, empty body.
- Express JSON error handler must also translate the body-parser `entity.too.large` to a friendly `413` message (the JSON handler already does this for JSON; make sure the raw parser does too).

### Frontend
- In `TransactionModal` (edit mode first; creating with a receipt can be a follow-up if you document it): a “Receipts” field where the user can pick a file (or take a photo on mobile via `accept="image/*,application/pdf"`), see upload progress/disabled state, a thumbnail for images (and a file chip for PDFs), open a receipt in a new tab / lightbox, and delete with confirmation. Client-side pre-checks for size/type are a convenience only — the server is the source of truth.
- Show a small paperclip indicator on transactions that have receipts in `TransactionList` (and on the Overview recent list).
- Clear error toasts/messages for oversize, wrong type, or failed upload; do not lose the rest of the form state on error.
- Works with keyboard and screen readers (drop zone has a visible label, the picker button is focusable, status announcements).

## Acceptance criteria

- [ ] Uploading a valid JPEG/PNG/WebP/PDF attaches it to the transaction, persists across restarts, and appears in the list after reload.
- [ ] Uploading a file disguised as an image (e.g. HTML or SVG bytes with `Content-Type: image/png`) is rejected; files over 3 MB, empty files and a 4th receipt per transaction are rejected with specific messages.
- [ ] `GET /api/receipts/:id` returns the original bytes with a safe content type and `nosniff`; ids that do not exist return `404`; no request can read files outside the receipts directory (write a test with `../` names).
- [ ] Deleting a receipt removes the file and metadata; deleting a transaction removes all of its receipt files.
- [ ] Server tests cover upload success, type sniffing failures, size/count limits, download headers, delete, cascade cleanup and traversal attempts.
- [ ] `server/data/receipts/` (or the configured directory) is git-ignored; README documents the new env var, endpoints and limits.
- [ ] `npm test` and `npm run build` pass.

## Hints

- Magic bytes: JPEG starts `FF D8 FF`; PNG `89 50 4E 47 0D 0A 1A 0A`; WebP `RIFF....WEBP`; PDF `25 50 44 46 2D` (`%PDF-`).
- `crypto.randomUUID()` or `randomBytes(16).toString('hex')` gives collision-free stored names; never use the uploaded filename on disk.
- `fs.rm(file, { force: true })` for cleanup; wrap DB + file operations so a DB failure does not leave an orphan file (write file → insert row; on insert error, unlink).
- If the import/backup issue exists, mention whether backup includes receipts and leave that to the backup issue if not.

## Out of scope

- OCR or extracting amounts from receipts.
- Cloud storage (S3 etc.) or image resizing/thumbnailing pipelines.
- Editing/replacing image contents in place.
