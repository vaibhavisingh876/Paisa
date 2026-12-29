import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';

/**
 * Start the real Express app against an in-memory SQLite database on an
 * ephemeral local port. Returns the db handle, base URL and a close helper.
 */
export async function startTestServer(options = {}) {
  const db = openDb({ file: ':memory:' });
  const app = createApp(db, options);
  const server = await new Promise((resolve) => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    db,
    baseUrl,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => {
          db.close();
          if (error) reject(error);
          else resolve();
        });
      }),
  };
}

async function parseResponse(response) {
  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  return { status: response.status, headers: response.headers, body, text };
}

/** Send a JSON request and return { status, headers, body, text }. */
export async function request(baseUrl, method, path, body) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return parseResponse(response);
}

/** Send a raw (possibly malformed) body with a JSON content type. */
export async function requestRaw(baseUrl, method, path, rawBody) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: rawBody,
  });
  return parseResponse(response);
}

/** Convenience helpers bound to one test server. */
export function apiFor(baseUrl) {
  return {
    get: (path) => request(baseUrl, 'GET', path),
    post: (path, body) => request(baseUrl, 'POST', path, body),
    patch: (path, body) => request(baseUrl, 'PATCH', path, body),
    put: (path, body) => request(baseUrl, 'PUT', path, body),
    del: (path) => request(baseUrl, 'DELETE', path),
  };
}
