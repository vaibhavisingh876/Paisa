import { computeEqualSplits } from './lib/expenseMath.js';

/**
 * Demo data that makes SplitEase feel alive the first time you open it.
 * Amounts are in paise (₹1 = 100 paise). `createdAt` uses SQLite datetime
 * format ("YYYY-MM-DD HH:MM:SS").
 */
const USERS = [
  { key: 'aarav', name: 'Aarav Sharma', email: 'aarav@example.com', avatarColor: '#2563eb' },
  { key: 'diya', name: 'Diya Patel', email: 'diya@example.com', avatarColor: '#be185d' },
  { key: 'kabir', name: 'Kabir Mehta', email: 'kabir@example.com', avatarColor: '#b45309' },
  { key: 'meera', name: 'Meera Iyer', email: 'meera@example.com', avatarColor: '#7c3aed' },
  { key: 'rohan', name: 'Rohan Das', email: 'rohan@example.com', avatarColor: '#0e7490' },
  { key: 'sana', name: 'Sana Khan', email: 'sana@example.com', avatarColor: '#4d7c0f' },
];

const ALL = ['aarav', 'diya', 'kabir', 'meera'];
const FLAT = ['aarav', 'meera', 'rohan', 'sana'];
const SURPRISE = ['aarav', 'kabir', 'meera', 'sana'];

const GROUPS = [
  {
    name: 'Goa Trip 2026',
    description: 'Flights, beachside stay, scooters and way too much seafood.',
    memberKeys: ALL,
    createdAt: '2026-12-01 09:00:00',
    expenses: [
      {
        title: 'Beachside villa (2 nights)',
        amountPaise: 960000,
        paidBy: 'kabir',
        category: 'Stay',
        spentOn: '2026-12-10',
        notes: 'Booked a 2BHK near Ashwem beach.',
        split: { mode: 'equal', participants: ALL },
      },
      {
        title: 'Airport cab to hotel',
        amountPaise: 115000,
        paidBy: 'aarav',
        category: 'Travel',
        spentOn: '2026-12-10',
        split: { mode: 'equal', participants: ALL },
      },
      {
        title: 'Scooter rentals',
        amountPaise: 180000,
        paidBy: 'meera',
        category: 'Travel',
        spentOn: '2026-12-11',
        notes: 'Diya took the bigger scooter, so she chips in more.',
        split: {
          mode: 'exact',
          shares: { aarav: 40000, diya: 50000, kabir: 45000, meera: 45000 },
        },
      },
      {
        title: 'Water sports package',
        amountPaise: 320000,
        paidBy: 'aarav',
        category: 'Entertainment',
        spentOn: '2026-12-11',
        notes: 'Meera sat this one out.',
        split: { mode: 'equal', participants: ['aarav', 'diya', 'kabir'] },
      },
      {
        title: 'Beach shack dinner',
        amountPaise: 240000,
        paidBy: 'diya',
        category: 'Food',
        spentOn: '2026-12-12',
        notes: 'Sunset Shack — the prawns were worth it.',
        split: { mode: 'equal', participants: ALL },
      },
      {
        title: 'Souvenir shopping',
        amountPaise: 85000,
        paidBy: 'diya',
        category: 'Shopping',
        spentOn: '2026-12-12',
        notes: 'Postcards, cashews and fridge magnets.',
        split: {
          mode: 'exact',
          shares: { aarav: 20000, diya: 25000, kabir: 20000, meera: 20000 },
        },
      },
      {
        title: 'Late-night ice cream',
        amountPaise: 60000,
        paidBy: 'kabir',
        category: 'Food',
        spentOn: '2026-12-13',
        split: { mode: 'equal', participants: ALL },
      },
      {
        title: 'Ferry & fuel top-up',
        amountPaise: 52000,
        paidBy: 'meera',
        category: 'Travel',
        spentOn: '2026-12-13',
        split: { mode: 'equal', participants: ALL },
      },
    ],
  },
  {
    name: 'Flat 402 — Monthly Bills',
    description: 'Rent, utilities and the eternal internet-speed debate.',
    memberKeys: FLAT,
    createdAt: '2026-12-01 09:30:00',
    expenses: [
      {
        title: 'December rent',
        amountPaise: 3200000,
        paidBy: 'aarav',
        category: 'Stay',
        spentOn: '2026-12-01',
        notes: 'Paid to the landlord via UPI.',
        split: { mode: 'equal', participants: FLAT },
      },
      {
        title: 'Electricity bill',
        amountPaise: 284000,
        paidBy: 'rohan',
        category: 'Utilities',
        spentOn: '2026-12-05',
        split: { mode: 'equal', participants: FLAT },
      },
      {
        title: 'Wi-Fi broadband',
        amountPaise: 99900,
        paidBy: 'sana',
        category: 'Utilities',
        spentOn: '2026-12-06',
        notes: '300 Mbps plan, split by work-from-home days.',
        split: {
          mode: 'exact',
          shares: { aarav: 30000, meera: 30000, rohan: 20000, sana: 19900 },
        },
      },
      {
        title: 'Weekly groceries',
        amountPaise: 436000,
        paidBy: 'meera',
        category: 'Groceries',
        spentOn: '2026-12-08',
        split: { mode: 'equal', participants: FLAT },
      },
      {
        title: 'Water cans & cleaning supplies',
        amountPaise: 72000,
        paidBy: 'rohan',
        category: 'Groceries',
        spentOn: '2026-12-14',
        split: { mode: 'equal', participants: FLAT },
      },
      {
        title: 'Streaming subscriptions',
        amountPaise: 149700,
        paidBy: 'sana',
        category: 'Entertainment',
        spentOn: '2026-12-15',
        notes: 'Netflix + Hotstar share for the month.',
        split: { mode: 'equal', participants: FLAT },
      },
      {
        title: 'Pizza night',
        amountPaise: 118000,
        paidBy: 'aarav',
        category: 'Food',
        spentOn: '2026-12-20',
        split: {
          mode: 'exact',
          shares: { aarav: 30000, meera: 30000, rohan: 28000, sana: 30000 },
        },
      },
    ],
  },
  {
    name: "Diya's Birthday Surprise",
    description: 'Operation: pull off the perfect surprise for Diya.',
    memberKeys: SURPRISE,
    createdAt: '2026-12-01 10:00:00',
    expenses: [
      {
        title: 'Birthday cake (red velvet)',
        amountPaise: 145000,
        paidBy: 'meera',
        category: 'Food',
        spentOn: '2026-12-22',
        split: { mode: 'equal', participants: SURPRISE },
      },
      {
        title: 'Decorations & fairy lights',
        amountPaise: 98000,
        paidBy: 'sana',
        category: 'Shopping',
        spentOn: '2026-12-22',
        split: { mode: 'equal', participants: SURPRISE },
      },
      {
        title: 'Table reservation at The Terrace',
        amountPaise: 150000,
        paidBy: 'aarav',
        category: 'Food',
        spentOn: '2026-12-23',
        notes: 'Advance payment; the rest will be settled at the venue.',
        split: {
          mode: 'exact',
          shares: { aarav: 30000, kabir: 40000, meera: 40000, sana: 40000 },
        },
      },
      {
        title: 'Gift fund',
        amountPaise: 400000,
        paidBy: 'kabir',
        category: 'Shopping',
        spentOn: '2026-12-24',
        notes: 'Noise-cancelling headphones she has been eyeing.',
        split: { mode: 'equal', participants: SURPRISE },
      },
    ],
  },
];

/**
 * Insert demo data. With `reset: true` all existing rows are removed first
 * (used by `npm run seed`). Without it, seeding is skipped when users exist.
 */
export function seedDatabase(db, { reset = false } = {}) {
  const run = db.transaction(() => {
    const existing = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
    if (existing > 0 && !reset) {
      return { users: existing, groups: 0, expenses: 0, skipped: true };
    }

    if (reset) {
      db.exec(`
        DELETE FROM expense_splits;
        DELETE FROM expenses;
        DELETE FROM group_members;
        DELETE FROM groups;
        DELETE FROM users;
        DELETE FROM sqlite_sequence
          WHERE name IN ('users', 'groups', 'expenses', 'expense_splits');
      `);
    }

    const insertUser = db.prepare(
      'INSERT INTO users (name, email, avatar_color) VALUES (?, ?, ?)',
    );
    const insertGroup = db.prepare(
      'INSERT INTO groups (name, description, created_at) VALUES (?, ?, ?)',
    );
    const insertMember = db.prepare(
      'INSERT INTO group_members (group_id, user_id) VALUES (?, ?)',
    );
    const insertExpense = db.prepare(`
      INSERT INTO expenses
        (group_id, title, amount_paise, paid_by, category, spent_on, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertSplit = db.prepare(
      'INSERT INTO expense_splits (expense_id, user_id, share_paise) VALUES (?, ?, ?)',
    );

    const userIds = {};
    for (const user of USERS) {
      const info = insertUser.run(user.name, user.email, user.avatarColor);
      userIds[user.key] = Number(info.lastInsertRowid);
    }

    let expenseCount = 0;
    for (const group of GROUPS) {
      const groupInfo = insertGroup.run(group.name, group.description, group.createdAt);
      const groupId = Number(groupInfo.lastInsertRowid);

      for (const key of group.memberKeys) {
        insertMember.run(groupId, userIds[key]);
      }

      for (const expense of group.expenses) {
        const splits =
          expense.split.mode === 'equal'
            ? computeEqualSplits(
                expense.amountPaise,
                expense.split.participants.map((key) => userIds[key]),
              )
            : Object.entries(expense.split.shares).map(([key, sharePaise]) => ({
                userId: userIds[key],
                sharePaise,
              }));

        const total = splits.reduce((sum, split) => sum + split.sharePaise, 0);
        if (total !== expense.amountPaise) {
          throw new Error(
            `Seed data error: "${expense.title}" splits add up to ${total} paise, expected ${expense.amountPaise}.`,
          );
        }

        const info = insertExpense.run(
          groupId,
          expense.title,
          expense.amountPaise,
          userIds[expense.paidBy],
          expense.category,
          expense.spentOn,
          expense.notes ?? '',
          `${expense.spentOn} 12:00:00`,
        );
        const expenseId = Number(info.lastInsertRowid);

        for (const split of splits) {
          insertSplit.run(expenseId, split.userId, split.sharePaise);
        }
        expenseCount += 1;
      }
    }

    return { users: USERS.length, groups: GROUPS.length, expenses: expenseCount, skipped: false };
  });

  return run();
}
