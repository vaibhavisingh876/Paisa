## Summary

Harden the SplitEase API with security headers, rate limiting, stricter request validation, and a documented security policy — without breaking local development.

## Current state

- `app.js` sets `cors({ origin: clientOrigin })`, `express.json({ limit: '100kb' })`, disables `x-powered-by`, and returns JSON errors. That is the extent of the hardening.
- There is no `helmet`/security headers, no rate limiting, no `SECURITY.md`, and no tests asserting these protections.
- Validation is hand-written in `server/src/services/groups.js` (already thorough, with `HttpError` and parameterised SQL) but has no shared schema abstraction and no explicit protection against unusual payloads (e.g. nested objects where strings are expected, prototype-polluting keys, extremely long arrays).
- Public exposure risk: the app has no authentication yet (tracked separately). Hardening should assume it may be run on a public host.

## What to build

### 1. Security headers

- Add `helmet` (or set headers manually if you justify it) with a tuned policy:
  - `Content-Security-Policy` appropriate for the SPA + API: default-src 'self'; scripts/styles from self (note: Vite's dev server injects inline scripts/HMR and the production build's inline theme script from the dark-mode issue may need a hash/nonce or `'unsafe-inline'` only for that script); `img-src 'self' data: blob:` (blob/data for receipt previews/favicon if those issues merge), `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`.
  - CSP must not break the Vite dev server (`npm run dev`) — typical approach: relax `script-src`/`connect-src` (and websocket `ws:`) only when `NODE_ENV !== 'production'`, or disable CSP in dev with a clear comment. Document the choice.
  - Keep `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` (or `strict-origin-when-cross-origin`), `X-Frame-Options: DENY` (or rely on `frame-ancestors`), disable `X-Powered-By` (already done). Enable HSTS only when an env flag indicates HTTPS termination (e.g. `ENABLE_HSTS=true`) so local HTTP isn't affected.

### 2. Rate limiting

- Add `express-rate-limit` (or a small in-memory limiter) on `/api`:
  - a general limit for all `/api` requests (e.g. 300 requests per 15 minutes per IP, configurable via env),
  - a stricter limit for write operations (POST/PATCH/PUT/DELETE) and future auth endpoints (e.g. 30 per 10 minutes; login stricter when auth lands),
  - JSON 429 response in the existing error shape (`{ "error": "Too many requests. Please try again in a few minutes." }`) plus standard `RateLimit-*` headers; `standardHeaders: true`, `legacyHeaders: false`.
  - honour `trust proxy` correctly for deployments behind a reverse proxy via an env var (e.g. `TRUST_PROXY=1`), documented, avoiding a naive `app.set('trust proxy', true)` that lets clients spoof IPs when not behind a proxy.
  - limits configurable by env and **disabled or set very high in `NODE_ENV=test`** (or expose a factory `createApp(db, { rateLimit })`) so tests are deterministic.
- Add tests: burst requests beyond a tiny configured limit → `429` with JSON body; health/read requests within limit still work; expected rate-limit headers present.

### 3. Request validation & payload hygiene

- Introduce a small shared validation layer/helpers (either a lightweight dependency like `zod` — allowed for this issue, discuss in comments — or a tidy internal helper) and route existing request bodies through it without changing successful payloads or existing error semantics (keep the `{ error: string }` shape and `400` statuses; tests should continue to pass).
- Ensure:
  - array inputs are length-bounded (e.g. `memberIds`, `participantIds`, `splits` capped at a sensible maximum like 100) and reject nested objects/arrays where primitives are expected;
  - every user-supplied string has a max length (title, notes, names, descriptions, emails if auth exists);
  - numeric fields reject `NaN`, `Infinity`, floats where integers are required, and out-of-range values (existing checks mostly cover this — add tests proving it);
  - reject payloads with unknown/unsupported top-level fields? (Optional: decide and document; at minimum do not let unexpected keys crash or be stored.)
- Verify SQL injection is impossible (all queries parameterised) and add a test with a malicious-looking title (e.g. `'); DROP TABLE expenses;--`) proving it is stored as plain text.
- Ensure error responses in production don't leak stack traces or internals (the central handler already hides unknown errors — add a test that a forced internal error returns the generic 500 message without `err.message`/stack).

### 4. CORS & configuration

- Allow multiple origins via `CLIENT_ORIGIN` (comma-separated) and disallow credentials for unknown origins; keep default `http://localhost:5173`. When the frontend is served by Express in production, same-origin requests need no CORS — confirm the config still works.
- Document any new env vars in `server/.env.example` and README.

### 5. Security policy & docs

- Add **`SECURITY.md`** at the repo root: supported versions, how to report a vulnerability privately (maintainer contact placeholder + GitHub private vulnerability reporting), what to include, and a commitment not to open public issues for vulnerabilities. Mention that the app currently ships without authentication (unless auth has merged) and should not be exposed publicly with real data.
- Add a short "Security" note in README linking `SECURITY.md` and listing the hardening features (headers, rate limits, validation).
- Run `npm audit --omit=dev` (server and client) and report results; update dependencies if needed.

## Acceptance criteria

- [ ] Security headers present on API responses (nosniff, frame options/frame-ancestors, referrer policy, CSP in production) with a documented dev/prod CSP strategy that keeps `npm run dev` fully working.
- [ ] General and write-specific rate limits return JSON `429` with standard headers; limits are configurable via env and test-friendly.
- [ ] Input validation rejects oversized arrays, malformed/nested payloads, and non-finite/out-of-range numbers with `400` JSON; all strings are length-bounded.
- [ ] New tests cover headers, rate-limit `429`, validation rejections, the SQL-injection-as-text case, and the generic 500 handler; all existing tests still pass.
- [ ] `CLIENT_ORIGIN` supports a comma-separated allowlist; trust-proxy configuration is explicit and documented.
- [ ] `SECURITY.md` exists and is linked from the README; new env vars documented in `.env.example`.
- [ ] `npm test` and `npm run build` pass; `npm audit --omit=dev` findings are reported in the PR (and fixed where reasonable).

## Hints

- Rate limiting in tests: pass options into `createApp` (e.g. `createApp(db, { rateLimit: { windowMs: 60_000, max: 3 } })`) rather than mutating env vars globally — cleaner and avoids cross-test interference.
- With `express-rate-limit` v7+, set `standardHeaders: 'draft-7'` or `true` and `legacyHeaders: false`; check the exact option names against the installed version's docs.
- If you use `zod`, map `ZodError` issues to the first friendly message (or a `details` array), keeping `{ error }` as the primary field so the frontend's `ApiError` continues to display it.
- CSP with Vite dev: HMR injects inline module scripts and uses WebSocket to `ws://localhost:5173`, so a dev-safe CSP needs `'unsafe-inline'`/`ws:` or should be omitted in dev. Be explicit and test both modes.
- Don't break the existing 100kb JSON limit behaviour (413 JSON response).

## Out of scope

- Authentication/authorization (separate advanced issue), CSRF specifics beyond SameSite cookies once auth exists, WAF/CDN rules, penetration testing.
- Secret management services, HTTPS certificate provisioning, or reverse-proxy configs.
- Rewriting every validation message (keep existing user-facing wording where tests depend on it).
