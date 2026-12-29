import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';

let db;
let server;
let baseUrl;

before(async () => {
  db = openDb({ file: ':memory:' });
  const app = createApp(db);
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  db.close();
});

test('GET /api/health reports the API as healthy', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.status, 'ok');
});

test('GET /api/groups returns the seeded demo groups with summary fields', async () => {
  const response = await fetch(`${baseUrl}/api/groups`);
  assert.equal(response.status, 200);
  const { groups } = await response.json();
  assert.ok(Array.isArray(groups));
  assert.ok(groups.length >= 3);

  const goaTrip = groups.find((group) => group.name === 'Goa Trip 2026');
  assert.ok(goaTrip, 'expected the "Goa Trip 2026" demo group');
  assert.equal(goaTrip.memberCount, 4);
  assert.ok(goaTrip.expenseCount > 0);
  assert.ok(goaTrip.totalPaise > 0);
});

test('POST /api/groups rejects a group with fewer than two members', async () => {
  const response = await fetch(`${baseUrl}/api/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Solo Group', memberIds: [1] }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.match(body.error, /at least 2 members/i);
});
