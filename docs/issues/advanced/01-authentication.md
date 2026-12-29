## Summary

Add real user accounts — registration, login, logout, and session persistence — and make every group and expense private to its members.

## Current state

SplitEase is a shared, unauthenticated workspace:

- `GET /api/users` returns everyone; there is no password or session concept.
- Every visitor sees and can edit every group.
- The seeded demo users (`aarav@example.com`, …) are just rows in `users`.
- `client/src/api.js` sends no credentials; there are no login/register screens.

This is the largest issue in the backlog. Please discuss your design in the comments **before** writing code; maintainers may help split it into smaller PRs (backend auth → route protection → frontend flows).

## What to build

### Database & security primitives

- Extend `users` with `password_hash` (never store plaintext or reversible encryption). Use a slow salted hash — `bcryptjs`/`bcrypt` (cost ≥ 10) or Node's built-in `crypto.scrypt` with per-user random salt and `timingSafeEqual` comparison. Add a `CHECK`/`NOT NULL` strategy that also handles existing seeded users (seed must hash passwords too).
- Seed demo accounts with a documented, obviously-demo password (e.g. `password123`) and show it on the login page as a hint in development. Document it in the README with a "change/disable in production" note.
- Sessions: signed **JWT** (or opaque session tokens stored in a `sessions` table) delivered in an **httpOnly, SameSite=Lax** cookie; set `Secure` when deployed over HTTPS (e.g. via `COOKIE_SECURE=true` or `NODE_ENV=production`). Secret comes from a new env var `SESSION_SECRET` (document in `server/.env.example`; refuse to start in production without it; provide a dev-only fallback with a warning). Cookie lifetime e.g. 7 days.

### Auth API (`/api/auth`)

| Method | Endpoint           | Behaviour |
| ------ | ------------------ | --------- |
| POST   | `/api/auth/register` | `{ name, email, password }` → validate (name 2–80 chars, valid email format, password min 8 chars with a sane max), normalise email lowercase, reject duplicates (`409`), hash password, create user, set session cookie, return safe user `{ id, name, email, avatarColor }` (never the hash). |
| POST   | `/api/auth/login`    | `{ email, password }` → verify, same generic error `Invalid email or password.` for unknown email or wrong password (`401`), set cookie, return user. |
| POST   | `/api/auth/logout`   | Clear cookie (`204` or `{ ok: true }`). |
| GET    | `/api/auth/me`       | Return the signed-in user, or `401`. |

Add a reusable `requireAuth` middleware that reads/verifies the cookie, loads the user, and attaches `req.user`.

### Authorization rules

- Apply `requireAuth` to all `/api/groups` and `/api/users` routes (and future mutation routes). Health/meta can remain public.
- `GET /api/groups` returns **only groups where the signed-in user is a member**.
- `GET /api/groups/:id` and all nested routes return **`404`** (not `403`) if the user is not a member, so group existence isn't leaked.
- `POST /api/groups`: the authenticated user is always included as a member; any listed `memberIds` must be existing users (an invite flow is out of scope).
- `POST /api/groups/:id/expenses`: the caller must be a member; payer/participants must be group members (existing rule).
- `GET /api/users`: return only what other signed-in users need to pick members (`id`, `name`, `avatarColor`) — omit emails.
- Keep existing balance/expense logic untouched; only access control changes.

### Frontend

- Add an auth context/hook (`client/src/auth/`) holding `user`, `loading`, `login`, `register`, `logout`; call `GET /api/auth/me` on boot.
- New pages/routes: `/login` and `/register` with clean forms (name, email, password, confirm password on register), inline validation, server error display, loading states, and links between them. Show demo credentials in a subtle dev hint box on the login page.
- Protect app routes: unauthenticated users are redirected to `/login` (preserving where they wanted to go, optional). Signed-in users visiting `/login` go to the dashboard.
- Header: show the signed-in user's avatar + name and a **Log out** button (dropdown or simple button + avatar). Logging out clears state and redirects to `/login`.
- `api.js`: handle `401` responses globally (e.g. throw a typed error and let the auth layer redirect/sign out); ensure cookies are sent (same-origin through the Vite proxy — set `credentials: 'include'` if you configure a separate API origin).
- Update the "Add group" modal: the signed-in user is automatically selected as a member (and cannot be deselected); other users remain selectable.
- Style auth pages with the existing design tokens; they must be responsive and accessible.

### Tests & docs

- Add API smoke tests using an in-memory DB and cookie-aware requests: register → me → create group → logout → me returns 401; duplicate email rejected; wrong password rejected; unauthenticated group access 401; a logged-in non-member gets 404 for another user's group; `GET /api/users` never exposes password hashes or emails.
- Update `README.md`: new `SESSION_SECRET` (and cookie) env vars, demo credentials, auth endpoints in the API table, and a short "Authentication" section.
- Update `.env.example`.

## Acceptance criteria

- [ ] Register, login, logout, and session persistence (refresh keeps you signed in) all work end to end in the browser.
- [ ] Passwords are stored only as salted hashes; no hash, token, or secret is ever returned by the API or logged.
- [ ] Auth cookie is `httpOnly` and `SameSite=Lax`; `Secure` is enabled via configuration in production.
- [ ] All group/expense/users endpoints require authentication; users only see groups they belong to; non-members get `404`.
- [ ] Demo accounts can sign in with the documented demo password; the login page shows the hint in development.
- [ ] Header shows the current user and a working Log out action; protected routes redirect to `/login`.
- [ ] New auth tests pass; `npm test` and `npm run build` pass; existing demo flows work when signed in.
- [ ] README and `.env.example` document all new configuration and credentials.

## Hints

- Verify cookie handling with two different users in two browser profiles/incognito windows — make sure data is isolated.
- Keep the auth service (`server/src/services/auth.js` or similar) separate from routes; hashing and token helpers are easy to unit test.
- JWT payload should only contain the user id (and maybe token version); load fresh user data from the DB on each request so deleted/changed users are handled.
- Because `schema.sql` is recreated rather than migrated, run `npm run seed` after changing it.
- If reviews get large, propose splitting into: (1) auth service + endpoints + tests, (2) route protection, (3) frontend login/register/logout.

## Out of scope

- OAuth/social login, magic links, email verification, password reset emails.
- Roles/permissions inside a group (admin vs member), invite links.
- Refresh-token rotation infrastructure or multi-device session management UI.
