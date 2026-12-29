import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { apiFor, startTestServer } from './helpers.js';

let server;
let local;

before(async () => {
  server = await startTestServer();
  local = apiFor(server.baseUrl);
});

after(async () => {
  await server.close();
});

async function seed(rows) {
  for (const row of rows) {
    const res = await local.post('/api/transactions', { type: 'expense', category: 'Other', ...row });
    assert.equal(res.status, 201, JSON.stringify(res.body));
  }
}

test('summary for an empty month is all zeros with a six-month trend and no budget', async () => {
  const response = await local.get('/api/summary?month=2020-03');
  assert.equal(response.status, 200);
  assert.equal(response.body.month, '2020-03');
  assert.equal(response.body.incomePaise, 0);
  assert.equal(response.body.expensePaise, 0);
  assert.equal(response.body.netPaise, 0);
  assert.equal(response.body.budgetPaise, null);
  assert.deepEqual(response.body.categoryBreakdown, []);
  assert.deepEqual(
    response.body.trend.map((entry) => entry.month),
    ['2019-10', '2019-11', '2019-12', '2020-01', '2020-02', '2020-03'],
  );
  for (const entry of response.body.trend) {
    assert.equal(entry.incomePaise, 0);
    assert.equal(entry.expensePaise, 0);
  }
});

test('summary computes totals, net, category breakdown and fills trend gaps', async () => {
  await seed([
    { type: 'income', title: 'August salary', amountPaise: 6000000, category: 'Salary', occurredOn: '2023-04-01' },
    { type: 'expense', title: 'August rent', amountPaise: 1500000, category: 'Rent', occurredOn: '2023-04-02' },
    { type: 'expense', title: 'August groceries', amountPaise: 420000, category: 'Food & Dining', occurredOn: '2023-04-05' },
    { type: 'expense', title: 'August lunch', amountPaise: 180000, category: 'Food & Dining', occurredOn: '2023-04-06' },
    { type: 'income', title: 'June freelance', amountPaise: 900000, category: 'Freelance', occurredOn: '2023-06-20' },
    { type: 'expense', title: 'June travel', amountPaise: 250000, category: 'Travel', occurredOn: '2023-06-21' },
    { type: 'income', title: 'April salary', amountPaise: 8000000, category: 'Salary', occurredOn: '2023-08-01' },
    { type: 'expense', title: 'April food', amountPaise: 500000, category: 'Food & Dining', occurredOn: '2023-08-02' },
    { type: 'expense', title: 'April books', amountPaise: 120000, category: 'Education', occurredOn: '2023-08-03' },
  ]);

  const response = await local.get('/api/summary?month=2023-08');
  assert.equal(response.status, 200);
  const summary = response.body;

  assert.equal(summary.month, '2023-08');
  assert.equal(summary.incomePaise, 8000000);
  assert.equal(summary.expensePaise, 620000);
  assert.equal(summary.netPaise, 7380000);

  assert.deepEqual(summary.categoryBreakdown, [
    { category: 'Food & Dining', totalPaise: 500000, count: 1 },
    { category: 'Education', totalPaise: 120000, count: 1 },
  ]);

  assert.deepEqual(summary.trend, [
    { month: '2023-03', incomePaise: 0, expensePaise: 0 },
    { month: '2023-04', incomePaise: 6000000, expensePaise: 2100000 },
    { month: '2023-05', incomePaise: 0, expensePaise: 0 },
    { month: '2023-06', incomePaise: 900000, expensePaise: 250000 },
    { month: '2023-07', incomePaise: 0, expensePaise: 0 },
    { month: '2023-08', incomePaise: 8000000, expensePaise: 620000 },
  ]);
});

test('summary handles year boundaries in the trend', async () => {
  const response = await local.get('/api/summary?month=2024-02');
  assert.deepEqual(
    response.body.trend.map((entry) => entry.month),
    ['2023-09', '2023-10', '2023-11', '2023-12', '2024-01', '2024-02'],
  );
});

test('summary defaults to the current month and rejects invalid month values', async () => {
  const current = await local.get('/api/summary');
  assert.equal(current.status, 200);
  assert.match(current.body.month, /^\d{4}-(0[1-9]|1[0-2])$/);

  for (const month of ['2026-00', '2026-13', '2026-1', 'December']) {
    const response = await local.get(`/api/summary?month=${month}`);
    assert.equal(response.status, 400, month);
    assert.match(response.body.error, /YYYY-MM/);
  }
});

test('budget can be set, read, updated, cleared and shows up in the summary', async () => {
  const initial = await local.get('/api/budget');
  assert.equal(initial.status, 200);
  assert.equal(initial.body.monthlyBudgetPaise, null);

  const set = await local.put('/api/budget', { monthlyBudgetPaise: 3000000 });
  assert.equal(set.status, 200);
  assert.equal(set.body.monthlyBudgetPaise, 3000000);

  const read = await local.get('/api/budget');
  assert.equal(read.body.monthlyBudgetPaise, 3000000);

  const summary = await local.get('/api/summary?month=2023-08');
  assert.equal(summary.body.budgetPaise, 3000000);

  const updated = await local.put('/api/budget', { monthlyBudgetPaise: 2500000 });
  assert.equal(updated.body.monthlyBudgetPaise, 2500000);

  const cleared = await local.put('/api/budget', { monthlyBudgetPaise: null });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.monthlyBudgetPaise, null);

  const after = await local.get('/api/summary?month=2023-08');
  assert.equal(after.body.budgetPaise, null);
});

test('budget rejects invalid values and leaves the saved budget unchanged', async () => {
  await local.put('/api/budget', { monthlyBudgetPaise: 1000000 });

  const badPayloads = [
    { monthlyBudgetPaise: 0 },
    { monthlyBudgetPaise: -500 },
    { monthlyBudgetPaise: 12.5 },
    { monthlyBudgetPaise: '1000' },
    { monthlyBudgetPaise: 1_000_000_001 },
    {},
    [],
  ];
  for (const payload of badPayloads) {
    const response = await local.put('/api/budget', payload);
    assert.equal(response.status, 400, JSON.stringify(payload));
  }

  const unchanged = await local.get('/api/budget');
  assert.equal(unchanged.body.monthlyBudgetPaise, 1000000);
});
