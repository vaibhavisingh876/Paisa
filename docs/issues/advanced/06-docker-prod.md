# Serve the built client from Express and add a Docker setup

**Area:** devops + backend · **Difficulty:** advanced

## Context

Today Paisa is development-only: `npm run dev` runs Vite on `:5173` (which proxies `/api` to Express on `:4000`), and `npm run build` writes static files to `client/dist`, but **nothing serves that build**. There is no root `start` script, no Dockerfile, no `.dockerignore`, and no documented way to run Paisa as a single production process. This issue makes “build once, run one server” real and packages it in Docker so a contributor can deploy it on a home server or NAS with a persistent volume.

## Current behaviour

- `server/src/app.js` defines only `/api/*` routes and a JSON 404 for unknown `/api/*` paths. CORS is restricted to `CLIENT_ORIGIN` (default `http://localhost:5173`).
- `client/vite.config.js` proxies `/api` to `http://localhost:4000` for development. `client/src/api.js` defaults to `VITE_API_URL || '/api'`, so a production build works from the same origin with no config.
- `server/src/config.js` reads optional `PORT`, `DB_FILE`, `CLIENT_ORIGIN` from `server/.env` or the environment; `index.js` calls `app.listen(config.port)`.
- No `Dockerfile`, `docker-compose.yml` or `.dockerignore` exists. CI builds the frontend but does not test a production start or a container build.

## Scope

### 1. Single-process production serving
- Extend `createApp` (or wrap it) so that when a built client exists (or when `SERVE_CLIENT=true`), Express serves `client/dist`:
  - `GET /assets/*` long-lived immutable caching (hashed filenames); `index.html` and `favicon.svg` served with `no-cache` so new deploys are picked up.
  - SPA fallback: non-`/api` `GET` requests that do not match a file return `client/dist/index.html` with `200` so client-side routes like `/transactions` and unknown paths reach the React router (which renders the 404 page). Unknown `/api/*` routes must still return JSON `404 { error: 'API route not found.' }` — keep the `/api` 404 before the fallback. Non-GET requests to unknown non-API paths should be `404`, not HTML.
  - Keep `createApp(db)` behaviour identical for tests/API-only use (e.g. an option `{ clientDist }`, defaulting to serving only if the folder exists; tests that don’t pass it should not accidentally serve a local build — decide and make it explicit).
  - Same-origin means CORS is unnecessary in production; keep `clientOrigin` configurable as today.
- Add a root `npm start` script (e.g. `npm --prefix server start`) and document `npm run build` → `npm start` → http://localhost:4000. Make sure `NODE_ENV=production` doesn’t change API behaviour in unwanted ways.

### 2. Docker
- Multi-stage `Dockerfile` at the repo root:
  - build stage: Node 22 (Debian slim variant, not Alpine unless you handle native `better-sqlite3` builds deliberately), install client deps (`npm ci`), `npm run build` in `client/`;
  - deps/runtime stage: install server production deps (`npm ci --omit=dev` in `server/`; include build tools such as `python3 make g++` in a throwaway layer only if a prebuilt `better-sqlite3` binary is unavailable for the platform, then remove them or copy only `node_modules` forward);
  - copy `server/src`, `server/package.json`, production `node_modules`, and the built `client/dist`;
  - run as the non-root `node` user, `WORKDIR /app/server`, `ENV NODE_ENV=production PORT=4000 DB_FILE=/data/paisa.db`, `VOLUME /data`, `EXPOSE 4000`, `HEALTHCHECK` against `/api/health` (use `node -e "fetch(...)"` — no curl/wget dependency), `CMD ["node", "src/index.js"]`.
- `.dockerignore`: `node_modules`, `client/dist`, `server/data`, `.git`, `.github`, `.env*`, `*.db*`, docs/images not needed, etc.
- `docker-compose.yml`: service `paisa`, build `.`, port `127.0.0.1:4000:4000` (bind to localhost by default because there is **no authentication** — add a comment), named volume mounted at `/data`, `restart: unless-stopped`.
- Verify `docker build` and `docker run` locally: add a transaction, restart the container, confirm data persists in the volume; confirm `/transactions` deep link returns the app and `/api/health` works.

### 3. CI & docs
- Add a CI job that builds the Docker image (no push) and runs a quick container smoke test (start container, poll `/api/health`, `curl` the `/` HTML and an unknown `/api/nope` JSON 404) — or at minimum `docker build`.
- Update `README.md`: a “Production build & Docker” section with commands for both plain Node and Docker/Compose, the volume/backup note (the SQLite DB is `/data/paisa.db`), the single-user/no-auth warning, and the `SERVE_CLIENT`/`clientDist` behaviour. Update the project structure tree for the new files.

## Acceptance criteria

- [ ] `npm run build && npm start` serves the app and API on `http://localhost:4000`; deep links (`/budgets`, `/transactions?type=expense`, `/does-not-exist`) return the SPA HTML; `/api/unknown` returns JSON `404`.
- [ ] Hashed assets are cached long-term and `index.html` is not; API responses are unaffected.
- [ ] `docker build -t paisa .` succeeds on a clean checkout and the image runs as a non-root user with data persisted in `/data` across container restarts.
- [ ] `docker compose up --build` works with the named volume; removing the container and recreating it keeps the data.
- [ ] Container health becomes `healthy`; `/api/health` responds inside the container.
- [ ] API-only tests still pass unchanged; new tests cover static serving/fallback/caching headers and the `/api` 404 precedence.
- [ ] CI stays green on Node 22/24 and builds the image; README documents production and Docker usage; `.dockerignore` keeps the build context small and excludes local data and `.env` files.

## Hints

- In Express 4, a SPA fallback like `app.get(/^\/(?!api\/).*/, ...)` or `app.get('*', ...)` registered **after** the `/api` routes and a final `/api` 404 handler avoids swallowing API 404s. Check `res.sendFile` paths with an absolute `clientDist` and set `index: false` on static if you want to control `index.html` headers yourself.
- Use `res.setHeader('Cache-Control', ...)` or `express.static` options (`immutable: true, maxAge: '1y'` for `/assets`, `setHeaders` for `index.html`).
- `server/src/index.js` currently logs a dev-ish message; a small startup log with the URL and DB path is fine.
- If the Docker build is slow on ARM (Apple Silicon), mention `--platform` / prebuilt binaries in the README troubleshooting.
- Remember `better-sqlite3` is a native module: copy `node_modules` from the build stage rather than re-installing in the runtime stage with different tools.

## Out of scope

- Kubernetes manifests, Helm charts or cloud-specific deployment templates.
- TLS/HTTPS termination and reverse-proxy configs (document that a proxy should sit in front if exposed).
- HTTPS/domain setup or publishing the image to a registry.
- Authentication (intentionally not part of Paisa; see the security hardening issue for the deployment warning wording).
