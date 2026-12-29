## Summary

Make SplitEase trivially self-hostable: a production build served by Express, packaged in a Docker image with `docker compose`, so anyone can run `docker compose up` and use the app on a single port.

## Current state

- Development runs two processes: Vite on `:5173` proxying `/api` to Express on `:4000`.
- The Express app only serves `/api/*`; it does not serve the built frontend (`client/dist`).
- There is no `Dockerfile`, `.dockerignore`, `docker-compose.yml`, or production config. SPA routes like `/groups/1` only work because Vite's dev server handles history fallback.

## What to build

### 1. Serve the production frontend from Express

- In `server/src/app.js` (or a small helper used by `index.js`), when enabled via env (e.g. `SERVE_CLIENT=true` or auto-detect a built `client/dist` with an explicit flag; document the choice), serve:
  - static assets from `client/dist` with long-lived immutable caching for hashed files under `/assets/` and sensible cache rules for `index.html` (no-cache),
  - an SPA history fallback for non-`/api` GET requests (so `/groups/1` returns `index.html`), while **unknown `/api/*` routes still return JSON 404** and non-GET requests are not swallowed.
- Resolve the dist path relative to the project (not the current working directory), and log a clear message if `SERVE_CLIENT` is on but the build is missing or running in dev.
- Make sure the API's CORS and JSON error handling keep working; same-origin production requests don't need CORS but it must not break.
- Add a smoke test that starts the app with a temporary dist directory and checks: `/` serves `index.html`, `/groups/1` serves `index.html`, `/assets/<file>` serves the asset, `/api/health` still returns JSON, `/api/nope` still returns JSON 404.

### 2. Docker image (`Dockerfile`, `.dockerignore`)

- Multi-stage build (pick a Node 22+ base image that works with `better-sqlite3`; `node:22-bookworm-slim` avoids musl/native build surprises, or verify Alpine works with prebuilds):
  - **Client build stage:** install client deps with lockfile (`npm ci --prefix client` or working dir), run `npm run build`, produce `client/dist`.
  - **Server/prod deps stage:** install **production** server deps (`npm ci --omit=dev --prefix server` or equivalent) — no Vite/dev deps in the final image.
  - **Final stage:** copy `server/` (src, package files, prod `node_modules`) and built `client/dist`; set `NODE_ENV=production`, `SERVE_CLIENT=true`, `DB_FILE=/app/data/splitease.db` (volume location), `PORT=4000`; run as a **non-root** user (e.g. the `node` user) with correct ownership of the data directory; `EXPOSE 4000`; add a `HEALTHCHECK` hitting `/api/health`; `CMD ["node", "src/index.js"]` with correct `WORKDIR`.
- `.dockerignore`: `node_modules` in all three places, `client/dist`, `.git`, `server/data`, `server/uploads`, `.env*`, logs, coverage, docs that aren't needed — keep the build context small.
- Ensure the SQLite DB auto-creates and auto-seeds on first boot inside the mounted `/app/data` directory, and that the non-root user can write there.

### 3. `docker-compose.yml`

- Single service (e.g. `app`) built from `.`, mapping `4000:4000`, a named volume (e.g. `splitease-data:/app/data`) for persistence, `restart: unless-stopped`, environment defaults, and the healthcheck.
- Optional: accept `PORT`/`SESSION_SECRET` style overrides via environment with sane defaults; document whether a `.env` file is needed (it should work with zero config for a local demo).

### 4. Documentation

- Add a **"Self-hosting with Docker"** section to `README.md`:
  - `docker compose up --build -d`, open `http://localhost:4000`,
  - how data persists in the named volume,
  - how to reset data (remove volume / run seed inside the container: `docker compose exec app node src/scripts/reset-db.js`),
  - how to configure env vars (e.g. compose `environment:` or an `.env`),
  - note that the demo has no authentication yet (or reference auth docs if merged) so don't expose it publicly as-is.
- Keep the existing local development workflow (`npm run setup && npm run dev`) completely unchanged and document both paths clearly.

### 5. Verification

- Verify locally (if Docker is available): `docker build`, `docker compose up`, hit health + create an expense, restart the container and confirm it persisted, then `docker compose down`.
- If Docker isn't available in your environment, state that clearly in the PR and verify the underlying production serving mode with `npm run build && SERVE_CLIENT=true npm --prefix server start` plus the new smoke test.
- Optionally (only if quick), add a CI job or step that builds the Docker image without pushing — do not block this issue on it.

## Acceptance criteria

- [ ] In production mode Express serves the built SPA with history fallback; unknown `/api/*` routes still return JSON 404 and `/api/health` works.
- [ ] `Dockerfile` is multi-stage, installs only production server deps in the final image, runs as non-root, exposes 4000, and has a working `HEALTHCHECK`.
- [ ] `docker compose up --build` starts the app on `http://localhost:4000` with zero extra configuration; demo data is seeded automatically on first boot.
- [ ] Data persists across container restarts via a named volume; reset instructions work.
- [ ] `.dockerignore` keeps the build context small (no local `node_modules`, DBs, or `.env` files inside the image).
- [ ] Local dev workflow and existing tests are unaffected; new production-serving smoke test passes; `npm run build` passes.
- [ ] README has clear self-hosting instructions and a security caveat about demo data/auth status.

## Hints

- For the SPA fallback in Express 4, a final middleware like `app.get(/^(?!\/api\/).*/, ...)` (regex route or a plain middleware checking `req.method === 'GET' && !req.path.startsWith('/api')`) avoids the `path-to-regexp` `*` syntax differences across Express versions. Make sure it runs after `/api` routes and only when serving the client.
- Compute `clientDist` from `import.meta.url` paths (e.g. `server/src/app.js` → `../../client/dist`) rather than `process.cwd()`.
- Don't copy `server/data` or `node_modules` from the host; let the final stage install/copy only what's needed.
- SQLite WAL mode creates `-wal`/`-shm` files next to the DB — the volume must cover the whole data directory (`/app/data`), not a single file.
- `better-sqlite3` native binary must match the container's Node version/glibc — building/installing inside the same base image stage guarantees this.

## Out of scope

- Hosted cloud deployments (Render/Railway/Fly/AWS), Kubernetes manifests, reverse proxy/TLS setup (mention as future docs ideas).
- CI/CD pipelines that publish images to a registry.
- Database migration tooling for existing data volumes (schema is still recreated from `schema.sql`; note implications in the reset instructions).
