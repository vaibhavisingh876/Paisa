import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { apiFor, startTestServer } from './helpers.js';

let server;
let api;

before(async () => {
  server = await startTestServer();
  api = apiFor(server.baseUrl);
});

after(async () => {
  await server.close();
});

test('create returns the stored transaction with defaults filled in', async () => {
  const response = await api.post('/api/transactions', {
    type: 'expense',
    title: '  Groceries at D-Mart  ',
    amountPaise: 248050,
    category: 'Food & Dining',
  });

  assert.equal(response.status, 201);
  const tx = response.body;
  assert.equal(tx.type, 'expense');
  assert.equal(tx.title, 'Groceries at D-Mart');
  assert.equal(tx.amountPaise, 248050);
  assert.equal(tx.category, 'Food & Dining');
  assert.equal(tx.notes, '');
  assert.match(tx.occurredOn, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(tx.createdAt);
  assert.equal(typeof tx.id, 'number');
});

test('create accepts income with an explicit date and notes', async () => {
  const response = await api.post('/api/transactions', {
    type: 'income',
    title: 'December salary',
    amountPaise: 8500000,
    category: 'Salary',
    occurredOn: '2026-12-01',
    notes: '  After TDS  ',
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.type, 'income');
  assert.equal(response.body.occurredOn, '2026-12-01');
  assert.equal(response.body.notes, 'After TDS');
});

test('validation rejects bad fields with specific 400 messages', async () => {
  const base = {
    type: 'expense',
    title: 'Coffee',
    amountPaise: 18000,
    category: 'Food & Dining',
    occurredOn: '2026-12-10',
  };
  const cases = [
    [{ ...base, type: 'transfer' }, /type/i],
    [{ ...base, title: '   ' }, /title is required/i],
    [{ ...base, title: 'x'.repeat(81) }, /80 characters or fewer/i],
    [{ ...base, amountPaise: 0 }, /greater than zero/i],
    [{ ...base, amountPaise: -500 }, /greater than zero/i],
    [{ ...base, amountPaise: 12.5 }, /whole number/i],
    [{ ...base, amountPaise: '100' }, /whole number/i],
    [{ ...base, amountPaise: 1_000_000_001 }, /cannot exceed/i],
    [{ ...base, category: 'Crypto' }, /valid expense category/i],
    [{ ...base, type: 'income', category: 'Rent' }, /valid income category/i],
    [{ ...base, occurredOn: '2026-02-31' }, /valid date/i],
    [{ ...base, occurredOn: '10/12/2026' }, /valid date/i],
    [{ ...base, notes: 'n'.repeat(301) }, /300 characters or fewer/i],
    [{ ...base, notes: 42 }, /notes must be text/i],
  ];

  for (const [payload, pattern] of cases) {
    const response = await api.post('/api/transactions', payload);
    assert.equal(response.status, 400, JSON.stringify(payload));
    assert.match(response.body.error, pattern);
  }
});

test('create rejects non-object bodies and type changes without a matching category', async () => {
  const empty = await api.post('/api/transactions', []);
  assert.equal(empty.status, 400);
  assert.match(empty.body.error, /JSON object/i);

  const created = await api.post('/api/transactions', {
    type: 'expense',
    title: 'Rent',
    amountPaise: 1200000,
    category: 'Rent',
    occurredOn: '2026-11-05',
  });
  assert.equal(created.status, 201);

  const switched = await api.patch(`/api/transactions/${created.body.id}`, { type: 'income' });
  assert.equal(switched.status, 400);
  assert.match(switched.body.error, /valid income category/i);

  const withCategory = await api.patch(`/api/transactions/${created.body.id}`, {
    type: 'income',
    category: 'Business',
  });
  assert.equal(withCategory.status, 200);
  assert.equal(withCategory.body.type, 'income');
  assert.equal(withCategory.body.category, 'Business');
  assert.equal(withCategory.body.title, 'Rent');
  assert.equal(withCategory.body.amountPaise, 1200000);
});

test('PATCH updates only the fields sent and returns the updated transaction', async () => {
  const created = await api.post('/api/transactions', {
    type: 'expense',
    title: 'Auto ride',
    amountPaise: 24000,
    category: 'Transport',
    occurredOn: '2026-12-12',
    notes: 'To office',
  });

  const updated = await api.patch(`/api/transactions/${created.body.id}`, {
    amountPaise: 26500,
    notes: '',
    occurredOn: '2026-12-13',
  });
  assert.equal(updated.status, 200);
  assert.deepEqual(
    {
      type: updated.body.type,
      title: updated.body.title,
      amountPaise: updated.body.amountPaise,
      category: updated.body.category,
      occurredOn: updated.body.occurredOn,
      notes: updated.body.notes,
    },
    {
      type: 'expense',
      title: 'Auto ride',
      amountPaise: 26500,
      category: 'Transport',
      occurredOn: '2026-12-13',
      notes: '',
    },
  );

  const bad = await api.patch(`/api/transactions/${created.body.id}`, { amountPaise: 0 });
  assert.equal(bad.status, 400);

  const stillThere = await api.get('/api/transactions?month=2026-12');
  const row = stillThere.body.transactions.find((tx) => tx.id === created.body.id);
  assert.equal(row.amountPaise, 26500);
});

test('PATCH and DELETE return 404 for unknown or malformed ids', async () => {
  for (const path of ['/api/transactions/999999', '/api/transactions/abc', '/api/transactions/0']) {
    const patched = await api.patch(path, { title: 'Nope' });
    assert.equal(patched.status, 404, `${path} PATCH`);
    assert.equal(patched.body.error, 'Transaction not found.');

    const deleted = await api.del(path);
    assert.equal(deleted.status, 404, `${path} DELETE`);
    assert.equal(deleted.body.error, 'Transaction not found.');
  }
});

test('DELETE removes the transaction and it no longer appears in lists', async () => {
  const created = await api.post('/api/transactions', {
    type: 'expense',
    title: 'To be deleted',
    amountPaise: 5000,
    category: 'Other',
    occurredOn: '2025-01-15',
  });

  const deleted = await api.del(`/api/transactions/${created.body.id}`);
  assert.equal(deleted.status, 204);
  assert.equal(deleted.text, '');

  const list = await api.get('/api/transactions?month=2025-01');
  assert.equal(list.body.transactions.length, 0);
});

test('list is ordered newest first with a stable tie-breaker on id', async () => {
  const fresh = await startTestServer();
  const local = apiFor(fresh.baseUrl);
  try {
    const rows = [
      { title: 'Old', occurredOn: '2026-08-01' },
      { title: 'Same day first', occurredOn: '2026-08-15' },
      { title: 'Same day second', occurredOn: '2026-08-15' },
      { title: 'Newest', occurredOn: '2026-08-20' },
    ];
    for (const row of rows) {
      const res = await local.post('/api/transactions', {
        type: 'expense',
        amountPaise: 1000,
        category: 'Other',
        ...row,
      });
      assert.equal(res.status, 201);
    }

    const list = await local.get('/api/transactions');
    assert.equal(list.status, 200);
    assert.equal(list.body.total, 4);
    assert.deepEqual(
      list.body.transactions.map((tx) => tx.title),
      ['Newest', 'Same day second', 'Same day first', 'Old'],
    );
  } finally {
    await fresh.close();
  }
});

test('list filters by month, type, category and search text', async () => {
  const fresh = await startTestServer();
  const local = apiFor(fresh.baseUrl);
  try {
    const fixtures = [
      { type: 'income', title: 'November salary', amountPaise: 5000000, category: 'Salary', occurredOn: '2026-11-01' },
      { type: 'income', title: 'Freelance logo project', amountPaise: 1500000, category: 'Freelance', occurredOn: '2026-12-04' },
      { type: 'expense', title: '100% juice pack', amountPaise: 12000, category: 'Food & Dining', occurredOn: '2026-12-05', notes: 'Weekend treat' },
      { type: 'expense', title: 'Metro card recharge', amountPaise: 30000, category: 'Transport', occurredOn: '2026-12-06', notes: 'monthly pass' },
      { type: 'expense', title: 'Electricity bill', amountPaise: 145000, category: 'Bills & Utilities', occurredOn: '2026-12-08' },
    ];
    for (const fixture of fixtures) {
      const res = await local.post('/api/transactions', fixture);
      assert.equal(res.status, 201);
    }

    const dec = await local.get('/api/transactions?month=2026-12');
    assert.equal(dec.body.total, 4);

    const decExpense = await local.get('/api/transactions?month=2026-12&type=expense');
    assert.deepEqual(decExpense.body.transactions.map((tx) => tx.title), [
      'Electricity bill',
      'Metro card recharge',
      '100% juice pack',
    ]);

    const transport = await local.get('/api/transactions?category=Transport');
    assert.deepEqual(transport.body.transactions.map((tx) => tx.title), ['Metro card recharge']);

    // Search covers title, notes and category.
    const titleMatch = await local.get('/api/transactions?q=freelance');
    assert.deepEqual(titleMatch.body.transactions.map((tx) => tx.title), ['Freelance logo project']);

    const notesMatch = await local.get(`/api/transactions?q=${encodeURIComponent('weekend')}`);
    assert.deepEqual(notesMatch.body.transactions.map((tx) => tx.title), ['100% juice pack']);

    const categoryMatch = await local.get(`/api/transactions?q=${encodeURIComponent('utilities')}`);
    assert.deepEqual(categoryMatch.body.transactions.map((tx) => tx.title), ['Electricity bill']);

    // LIKE wildcards in the query are treated literally.
    const percentMatch = await local.get(`/api/transactions?q=${encodeURIComponent('100%')}`);
    assert.deepEqual(percentMatch.body.transactions.map((tx) => tx.title), ['100% juice pack']);

    const underscoreMatch = await local.get('/api/transactions?q=_');
    assert.equal(underscoreMatch.body.total, 0);

    const combined = await local.get('/api/transactions?month=2026-12&type=expense&category=Transport&q=metro');
    assert.equal(combined.body.total, 1);
    assert.equal(combined.body.transactions[0].title, 'Metro card recharge');
  } finally {
    await fresh.close();
  }
});

test('list rejects invalid filter values', async () => {
  for (const query of ['month=2026-13', 'month=Dec-2026', 'type=transfer', `q=${'x'.repeat(101)}`]) {
    const response = await api.get(`/api/transactions?${query}`);
    assert.equal(response.status, 400, query);
    assert.ok(response.body.error);
  }
});

test('awkward titles are stored and returned as plain text', async () => {
  const nasty = "'); DROP TABLE transactions;-- <script>alert(1)</script>";
  const created = await api.post('/api/transactions', {
    type: 'expense',
    title: nasty,
    amountPaise: 100,
    category: 'Other',
    occurredOn: '2024-06-01',
    notes: '<b>bold</b>',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.title, nasty);
  assert.equal(created.body.notes, '<b>bold</b>');

  const list = await api.get('/api/transactions?month=2024-06');
  assert.equal(list.status, 200);
  assert.equal(list.body.transactions[0].title, nasty);

  // The table still exists and can accept new rows.
  const after = await api.post('/api/transactions', {
    type: 'income',
    title: 'Still working',
    amountPaise: 100,
    category: 'Other',
    occurredOn: '2024-06-02',
  });
  assert.equal(after.status, 201);
});
