## Summary

Let users attach a receipt image (photo/screenshot of a bill) to an expense so the group can verify what was spent.

## Current state

- Expenses have no file or attachment concept.
- The API only accepts JSON (`express.json()` in `app.js`); there is no multipart parsing, file storage, or static file serving.
- `server/uploads/` does not exist and is not in `.gitignore`.

## What to build

### Storage & security rules

- Add a new dependency for multipart handling (e.g. `multer` with memory or disk storage, or `busboy`) — this issue explicitly allows adding it. Discuss the choice in the comments.
- Accept **only** raster images: `image/jpeg`, `image/png`, `image/webp`. Maximum size **5 MB**.
- **Do not trust the client-provided MIME type or filename.** Sniff the file signature (magic bytes): JPEG starts `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WebP `RIFF....WEBP`. Reject anything else (including SVG, HTML, PDF, or polyglot files) with a clear `400`/`415` error.
- Store files under `server/uploads/` (git-ignored; configurable via `UPLOAD_DIR`) using a random server-generated filename (`crypto.randomUUID()` + correct extension). Never use the original filename on disk.
- Enforce the size limit in the upload middleware (and handle the library's "file too large" error explicitly → `413`). Add a 1-file-per-request limit.

### Database (`server/src/schema.sql`)

Add receipt metadata to `expenses` (or a separate `expense_receipts` table if you prefer 1-to-many later):
- e.g. `receipt_file`, `receipt_mime`, `receipt_size`, `receipt_original_name` (nullable for expenses without receipts). Remember `schema.sql` is recreated on reset — roll the seed and test setup accordingly.

### API

- `POST /api/expenses/:id/receipt` — `multipart/form-data` with field `receipt`. Validates expense exists, validates file, replaces any existing receipt (deleting the old file), updates the DB, returns the updated expense incl. `receiptUrl` (and maybe `hasReceipt`). If an old file was replaced and the DB update fails, don't leave orphaned files / broken references.
- `GET /api/expenses/:id/receipt` — streams the stored file inline with the stored `Content-Type`, `Content-Length`, and safe headers (`X-Content-Type-Options: nosniff`, sensible `Cache-Control`). Only look up files by expense id / DB record — never accept a filename/path from the client (no path traversal).
- `DELETE /api/expenses/:id/receipt` — removes the DB reference + deletes the file (`204`), `404` if none exists.
- `GET /api/groups/:id` expense objects include a receipt reference/URL (e.g. `receiptUrl: "/api/expenses/12/receipt"` or `null`) so the UI can render it.
- Uploading/replacing/deleting a receipt does not alter amounts, splits, or balances.

### Cleanup

- Add a helper `deleteReceiptFile(file)` used when a receipt is replaced/removed.
- Because the existing app has no delete-expense endpoint yet, note in the PR how deletion should clean up files, and if/when the "delete expense" issue is merged, make sure it removes the file. (Coordinate in comments.) At minimum provide a script or note for orphan cleanup.

### Frontend

- In the **Add expense** flow: an optional file picker ("Attach a receipt (optional)") accepting `.jpg,.jpeg,.png,.webp` with client-side checks for type/size and an image preview before submitting. Implementation approach is up to you:
  - create the expense first, then upload the receipt (handling upload failure gracefully with a message and option to retry from the expense row), **or**
  - extend the create endpoint to accept multipart (more invasive; only if clean).
- In `ExpenseList`:
  - if an expense has a receipt, show a subtle "Receipt" link/button/icon (accessible label including the expense title) that opens a lightbox/modal (reuse `Modal.jsx`) with the image, a "Download / open original" link, and a close button.
  - add "Add receipt" on expenses without one (small action in the expense row or details area) and "Remove receipt" where one exists, with confirmation.
- Show uploading progress/disabled state and clear inline errors (wrong type, too large, network failure).
- Ensure previews/lightboxes work on mobile and with the keyboard.

### Tests, config & docs

- Add `server/uploads/` (or `UPLOAD_DIR`) to `.gitignore`, and mention it in `server/.env.example`.
- Tests (use tiny in-memory buffers/fixtures — you can generate a 1×1 PNG buffer in the test): valid PNG upload + fetch returns bytes and `image/png`; reject text file renamed `.png` (magic bytes check), reject oversized file, reject unknown expense (`404`), delete removes file from disk, replacing deletes the old file, path traversal attempt on the fetch route fails, `GET /groups/:id` exposes the receipt URL.
- README: document the feature, accepted types/size limit, new endpoints, and storage location.

## Acceptance criteria

- [ ] Only real JPEG/PNG/WebP files ≤ 5 MB are accepted (magic-byte sniffing, enforced server-side); invalid files are rejected with clear errors.
- [ ] Upload, replace, view, download, and delete receipt flows work end to end in the browser.
- [ ] Files are stored with random server-generated names under the uploads directory, never with client-supplied paths; the fetch route cannot be used to read arbitrary files.
- [ ] Expense objects expose `receiptUrl` (or equivalent) in group detail responses.
- [ ] Replacing/deleting removes the old file from disk; files/dirs are git-ignored.
- [ ] Receipts do not change balances or expense totals.
- [ ] Tests cover valid upload/fetch, invalid type/size, 404s, deletion & replacement cleanup; `npm test` and `npm run build` pass.
- [ ] README and `.env.example` updated.

## Hints

- With `multer.memoryStorage()`, you get `req.file.buffer` — perfect for sniffing magic bytes and checking size before writing to disk with `fs.writeFileSync`/`fs.promises.writeFile`. This keeps partial/corrupt files off disk when validation fails.
- Handle malformed multipart requests gracefully (multer errors must map to JSON `400`/`413`, not HTML stack traces).
- For the lightbox image element, set meaningful `alt` text (e.g. "Receipt for Beach shack dinner").
- If authentication (separate issue) is merged first, these endpoints must require login and only allow members of the expense's group to upload/view/delete.

## Out of scope

- Cloud storage (S3, Cloudinary), CDN URLs, signed-URL expiry.
- PDF receipts, OCR/data extraction, multiple receipts per expense, image compression/resizing pipeline (mention as future work if relevant).
- Virus scanning beyond basic type/signature validation.
