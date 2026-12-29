import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { apiFor, requestRaw, startTestServer } from './helpers.js';

let server;
let api;

before(async () => {
  server = await startTestServer();
  api = apiFor(server.baseUrl);
});

after(async () => {
  await server.close();
});

test('health check responds with ok and no x-powered-by header', async () => {
  const response = await api.get('/api/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
  assert.equal(response.body.service, 'paisa-api');
  assert.equal(response.headers.get('x-powered-by'), null);
});

test('meta lists expense and income categories and the amount limit', async () => {
  const response = await api.get('/api/meta');
  assert.equal(response.status, 200);
  assert.equal(response.body.currency, 'INR');
  assert.ok(response.body.expenseCategories.includes('Food & Dining'));
  assert.ok(response.body.incomeCategories.includes('Salary'));
  assert.equal(response.body.expenseCategories.at(-1), 'Other');
  assert.equal(response.body.incomeCategories.at(-1), 'Other');
  assert.equal(response.body.maxAmountPaise, 1_000_000_000);
});

test('unknown API routes return a JSON 404', async () => {
  const response = await api.get('/api/does-not-exist');
  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: 'API route not found.' });
});

test('malformed and oversized JSON bodies return friendly JSON errors', async () => {
  const malformed = await requestRaw(server.baseUrl, 'POST', '/api/transactions', '{"type": "expense",');
  assert.equal(malformed.status, 400);
  assert.deepEqual(malformed.body, { error: 'Request body must be valid JSON.' });

  const huge = JSON.stringify({
    type: 'expense',
    title: 'x'.repeat(120_000),
    amountPaise: 100,
    category: 'Other',
  });
  const tooLarge = await requestRaw(server.baseUrl, 'POST', '/api/transactions', huge);
  assert.equal(tooLarge.status, 413);
  assert.deepEqual(tooLarge.body, { error: 'Request body is too large.' });
});
