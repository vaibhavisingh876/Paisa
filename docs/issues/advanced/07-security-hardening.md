# Harden the API with security headers, rate limiting and host binding

**Area:** backend + security · **Difficulty:** advanced

## Context

Paisa is intentionally a **single-user, local-first app without authentication**: anyone who can reach the server can read and change the data. That is a reasonable design for a tool running on `localhost`, but it means the defaults and the edges deserve care. If a user runs Paisa on a home server or exposes it through a tunnel, today the API listens on all interfaces, sends only minimal headers, has no rate limiting, and there is no written security model. This issue hardens what can be hardened **without adding auth** and documents the boundary honestly.

## Current behaviour

- `server/src/index.js` calls `app.listen(config.port)` with no host → binds all interfaces.
- `app.js`: `x-powered-by` is disabled, `cors` is restricted to `clientOrigin`, JSON bodies are limited to `100kb`, unknown `/api` routes return `{ error: 'API route not found.' }`, malformed JSON → `400 Request body must be valid JSON.`, oversized JSON → `413 Request body is too large.`, and unexpected errors → generic `500` without a stack trace (logged with `console.error`). Those are good — keep them.
- No security headers middleware (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` / `frame-ancestors`, `Permissions-Policy`), no rate limiting, no request logging, no `HOST`/`TRUST_PROXY` settings.
- `createApp(db, { clientOrigin })` is created once per test server; tests must remain fast and deterministic.
- `.github/` has no Dependabot configuration and CI does not run `npm audit`.
- There is no `SECURITY.md`.

## Scope

### 1. Security headers
- Add a small middleware in `server/src/` (no new runtime dependency) that sets on every response:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY` and/or CSP `frame-ancestors 'none'`
  - `Referrer-Policy: no-referrer`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()` (or similarly minimal)
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Resource-Policy: same-origin` when serving only local assets
- Content-Security-Policy: only meaningful when Express serves the built client (separate Docker/prod-serving issue). If static serving exists, add a configurable CSP compatible with the actual page: scripts/styles from self, `style-src` allowing the Google Fonts stylesheet (`https://fonts.googleapis.com`) and inline styles only if truly required by React `style` props, `font-src 'self' https://fonts.gstatic.com`, `img-src 'self' data:`, `connect-src 'self'` plus the configured API origin if `VITE_API_URL` is cross-origin. Verify the app loads with zero CSP violations in the browser console in dev (Vite) and built production mode. If static serving has not landed yet, put the CSP behind config and implement the non-CSP headers now, with a follow-up note. Self-hosting the Manrope font under `client/public/fonts/` is welcome if it simplifies CSP — mention it in the PR.

### 2. Rate limiting
- Add an in-memory rate limiter (fixed window or token bucket) with no external store:
  - sensible defaults: e.g. mutations (`POST`/`PATCH`/`PUT`/`DELETE` under `/api`) limited to 60 requests per minute per IP, all `/api` GETs to 300 per minute; configurable through `createApp(db, { rateLimit })` and/or env (`RATE_LIMIT_DISABLED=true` for tests if you prefer);
  - `429 { error: 'Too many requests. Please slow down and try again shortly.' }` with a `Retry-After` header (seconds) and `RateLimit-*` headers if you like;
  - periodic cleanup or lazy expiry so the bucket map cannot grow without bound; cap map size or expire idle entries;
  - keyed by `req.ip`, which respects Express `trust proxy`; make `TRUST_PROXY` an env setting (default off) and document that enabling it without a trusted reverse proxy lets clients spoof `X-Forwarded-For` to bypass limits;
  - ensure background API polling during normal UI use (month switching, editing, toasts) does not trip the limit.

### 3. Host binding & request hardening
- Add `HOST` to config, defaulting to `127.0.0.1` (localhost only). Document that Docker or LAN usage must set `HOST=0.0.0.0` explicitly, and log the bound address on startup.
- Reject JSON request bodies that contain `__proto__`, `constructor` or `prototype` keys (recursively) with `400 { error: 'Request body contains a disallowed key.' }` before they reach services — a small recursive check on parsed bodies. Add tests.
- If a request has a body on `POST`/`PATCH`/`PUT` but is not `Content-Type: application/json` (for the JSON routes), return `415 { error: 'Content-Type must be application/json.' }`; make sure the existing client always sends the header (it does). Keep `DELETE` and body-less requests working.
- Keep CORS strict: never allow `CLIENT_ORIGIN=*` silently — reject or warn clearly at startup if someone sets a wildcard. Same-origin production serving needs no CORS.
- Add a lightweight request logger (method, path, status, duration) in non-test mode; do not log request bodies, headers or the DB path secrets.

### 4. Dependency & reporting hygiene
- Add `.github/dependabot.yml` covering npm in `/`, `/server`, `/client` and `github-actions`, weekly.
- Add `npm audit --audit-level=high` (or an equivalent non-blocking advisory step first) to CI for the three package roots; document the policy in `CONTRIBUTING.md`.
- Add a `SECURITY.md` with: the threat model (local single-user, no auth by design), “do not expose Paisa directly to the internet without your own access control / reverse-proxy auth / tunnel”, how to report a vulnerability privately, and what is in scope (injection, DoS via unbounded input, path traversal, XSS in the UI) vs out of scope (missing login, physical access to the machine, the SQLite file itself).
- Update the README “Security” note and env table (`HOST`, `TRUST_PROXY`, `RATE_LIMIT_*`).

## Acceptance criteria

- [ ] Every API response (success and error) carries the security headers above; the built app loads with no CSP violations (or CSP is config-gated with a tracked follow-up if prod serving is not merged yet).
- [ ] Exceeding the mutation limit returns `429` with `Retry-After`; normal UI flows never hit the limit; limiter state does not grow unbounded (test expiry/cleanup).
- [ ] `HOST` defaults to `127.0.0.1`; setting `HOST=0.0.0.0` binds all interfaces; startup log shows the actual address.
- [ ] Bodies with `__proto__`/`constructor`/`prototype` keys are rejected with `400` at any nesting depth; non-JSON content types with a body get `415`; malformed JSON and oversize bodies still return the existing `400`/`413` messages.
- [ ] Server tests cover headers, rate limiting (with an injectable clock or low limit), prototype-key rejection, content-type enforcement, wildcard-origin rejection and that existing 21+ tests keep passing without hitting the limiter.
- [ ] `SECURITY.md`, Dependabot config, CI audit step and README updates are in place.
- [ ] `npm test` and `npm run build` pass; no new runtime dependencies required (if you believe one is essential — e.g. `helmet` — justify it in the issue first).

## Hints

- Keep `createApp(db, options)` pure and injectable: pass `{ rateLimit: { max, windowMs, now } }` or disable it in tests except the limiter’s own test file.
- For the prototype-key check, walk arrays and plain objects iteratively/recursively and stop at the first disallowed own key (`Object.keys`), returning a fixed message (don’t echo the key path from untrusted input unless you escape it).
- Rate limiter: a `Map<ip, { count, resetAt }>` with a `setInterval(...).unref()` cleanup, or lazy cleanup on access plus a max-entries cap. Remember `Retry-After` is in whole seconds, minimum 1.
- Don’t break the Vite dev proxy (`/api` → `http://localhost:4000`): the proxy forwards the client IP as `127.0.0.1`, so dev limits apply per machine — fine for one developer.

## Out of scope

- Authentication, accounts, sessions, multi-user permissions (intentionally excluded from Paisa’s scope).
- HTTPS/TLS certificates or reverse-proxy configuration files.
- WAF, intrusion detection, or external logging services.
- Encrypting the SQLite file at rest.
