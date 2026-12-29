import {
  CATEGORIES,
  MAX_AMOUNT_PAISE,
  MAX_GROUP_DESCRIPTION_LENGTH,
  MAX_GROUP_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_TITLE_LENGTH,
  MIN_GROUP_MEMBERS,
} from '../lib/constants.js';
import { HttpError } from '../lib/httpError.js';
import { computeEqualSplits } from '../lib/expenseMath.js';
import { computeBalances, computeSettlements } from '../lib/balances.js';

const rupeeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function formatPaise(paise) {
  return rupeeFormatter.format(paise / 100);
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function readOptionalText(value, field, maxLength) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field} must be text.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new HttpError(400, `${field} must be ${maxLength} characters or fewer.`);
  }
  return trimmed;
}

function readPositiveId(value, message) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new HttpError(400, message);
  }
  return value;
}

function getGroupMembers(db, groupId) {
  return db
    .prepare(
      `SELECT u.id, u.name, u.email, u.avatar_color AS avatarColor
       FROM group_members gm
       JOIN users u ON u.id = gm.user_id
       WHERE gm.group_id = ?
       ORDER BY u.name COLLATE NOCASE`,
    )
    .all(groupId);
}

/** All groups with the summary fields the dashboard needs. */
export function listGroups(db) {
  const groups = db
    .prepare(
      `SELECT
         g.id,
         g.name,
         g.description,
         g.created_at AS createdAt,
         (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS memberCount,
         (SELECT COUNT(*) FROM expenses e WHERE e.group_id = g.id) AS expenseCount,
         (SELECT COALESCE(SUM(e.amount_paise), 0) FROM expenses e WHERE e.group_id = g.id) AS totalPaise
       FROM groups g
       ORDER BY g.created_at DESC, g.id DESC`,
    )
    .all();

  const members = db
    .prepare(
      `SELECT gm.group_id AS groupId, u.id, u.name, u.avatar_color AS avatarColor
       FROM group_members gm
       JOIN users u ON u.id = gm.user_id
       ORDER BY u.name COLLATE NOCASE`,
    )
    .all();

  const membersByGroup = new Map();
  for (const { groupId, ...member } of members) {
    if (!membersByGroup.has(groupId)) membersByGroup.set(groupId, []);
    membersByGroup.get(groupId).push(member);
  }

  return groups.map((group) => ({
    ...group,
    members: membersByGroup.get(group.id) ?? [],
  }));
}

/** Full detail for one group: members, expenses, balances and settlement suggestions. */
export function getGroupDetail(db, groupId) {
  const group = db
    .prepare(
      `SELECT id, name, description, created_at AS createdAt
       FROM groups WHERE id = ?`,
    )
    .get(groupId);
  if (!group) return null;

  const members = getGroupMembers(db, groupId);

  const expenseRows = db
    .prepare(
      `SELECT
         e.id,
         e.title,
         e.amount_paise AS amountPaise,
         e.paid_by AS paidBy,
         u.name AS paidByName,
         e.category,
         e.spent_on AS spentOn,
         e.notes,
         e.created_at AS createdAt
       FROM expenses e
       JOIN users u ON u.id = e.paid_by
       WHERE e.group_id = ?
       ORDER BY e.spent_on DESC, e.id DESC`,
    )
    .all(groupId);

  const splitRows = db
    .prepare(
      `SELECT
         es.expense_id AS expenseId,
         es.user_id AS userId,
         u.name AS userName,
         es.share_paise AS sharePaise
       FROM expense_splits es
       JOIN expenses e ON e.id = es.expense_id
       JOIN users u ON u.id = es.user_id
       WHERE e.group_id = ?
       ORDER BY es.id`,
    )
    .all(groupId);

  const splitsByExpense = new Map();
  for (const { expenseId, ...split } of splitRows) {
    if (!splitsByExpense.has(expenseId)) splitsByExpense.set(expenseId, []);
    splitsByExpense.get(expenseId).push(split);
  }

  const expenses = expenseRows.map((expense) => ({
    ...expense,
    splits: splitsByExpense.get(expense.id) ?? [],
  }));

  const totalPaise = expenses.reduce((sum, expense) => sum + expense.amountPaise, 0);
  const balances = computeBalances(members, expenses);
  const settlements = computeSettlements(balances);

  return { ...group, members, expenses, totalPaise, balances, settlements };
}

/** Create a group and attach its initial members. */
export function createGroup(db, body) {
  if (!isPlainObject(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) throw new HttpError(400, 'Group name is required.');
  if (name.length > MAX_GROUP_NAME_LENGTH) {
    throw new HttpError(400, `Group name must be ${MAX_GROUP_NAME_LENGTH} characters or fewer.`);
  }

  const description = readOptionalText(body.description, 'Description', MAX_GROUP_DESCRIPTION_LENGTH);

  if (!Array.isArray(body.memberIds)) {
    throw new HttpError(400, 'memberIds must be an array of user ids.');
  }
  if (body.memberIds.some((id) => !Number.isInteger(id) || id <= 0)) {
    throw new HttpError(400, 'Each member id must be a positive integer.');
  }
  const memberIds = [...new Set(body.memberIds)];
  if (memberIds.length < MIN_GROUP_MEMBERS) {
    throw new HttpError(400, `Pick at least ${MIN_GROUP_MEMBERS} members for the group.`);
  }

  const placeholders = memberIds.map(() => '?').join(', ');
  const found = db
    .prepare(`SELECT id FROM users WHERE id IN (${placeholders})`)
    .all(...memberIds);
  if (found.length !== memberIds.length) {
    const foundIds = new Set(found.map((row) => row.id));
    const missing = memberIds.filter((id) => !foundIds.has(id));
    throw new HttpError(400, `Unknown member id(s): ${missing.join(', ')}.`);
  }

  const createdAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const insertGroup = db.prepare(
    'INSERT INTO groups (name, description, created_at) VALUES (?, ?, ?)',
  );
  const insertMember = db.prepare(
    'INSERT INTO group_members (group_id, user_id) VALUES (?, ?)',
  );

  const create = db.transaction(() => {
    const info = insertGroup.run(name, description, createdAt);
    const groupId = Number(info.lastInsertRowid);
    for (const userId of memberIds) insertMember.run(groupId, userId);
    return groupId;
  });

  const groupId = create();
  return getGroupDetail(db, groupId);
}

/** Build the API shape for a single expense. */
export function getExpenseById(db, expenseId) {
  const expense = db
    .prepare(
      `SELECT
         e.id,
         e.group_id AS groupId,
         e.title,
         e.amount_paise AS amountPaise,
         e.paid_by AS paidBy,
         u.name AS paidByName,
         e.category,
         e.spent_on AS spentOn,
         e.notes,
         e.created_at AS createdAt
       FROM expenses e
       JOIN users u ON u.id = e.paid_by
       WHERE e.id = ?`,
    )
    .get(expenseId);
  if (!expense) return null;

  const splits = db
    .prepare(
      `SELECT es.user_id AS userId, u.name AS userName, es.share_paise AS sharePaise
       FROM expense_splits es
       JOIN users u ON u.id = es.user_id
       WHERE es.expense_id = ?
       ORDER BY es.id`,
    )
    .all(expenseId);

  return { ...expense, splits };
}

/**
 * Validate and store a new expense.
 *
 * Supported split modes:
 *  - "equal": participantIds[] share the amount equally (leftover paise are
 *    distributed one each to the first participants).
 *  - "exact": splits[] = [{ userId, amountPaise }] must add up to the total.
 */
export function createExpense(db, groupId, body) {
  const group = db.prepare('SELECT id FROM groups WHERE id = ?').get(groupId);
  if (!group) throw new HttpError(404, 'Group not found.');

  if (!isPlainObject(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }

  const memberIds = new Set(
    db.prepare('SELECT user_id FROM group_members WHERE group_id = ?').all(groupId).map((r) => r.user_id),
  );

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title) throw new HttpError(400, 'Expense title is required.');
  if (title.length > MAX_TITLE_LENGTH) {
    throw new HttpError(400, `Expense title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
  }

  if (!Number.isInteger(body.amountPaise) || body.amountPaise <= 0) {
    throw new HttpError(400, 'Amount must be a positive whole number of paise.');
  }
  if (body.amountPaise > MAX_AMOUNT_PAISE) {
    throw new HttpError(400, `Amount cannot exceed ${formatPaise(MAX_AMOUNT_PAISE)}.`);
  }
  const amountPaise = body.amountPaise;

  const paidBy = readPositiveId(body.paidBy, 'paidBy must be the user id of a group member.');
  if (!memberIds.has(paidBy)) {
    throw new HttpError(400, 'The payer must be a member of this group.');
  }

  const category = body.category === undefined || body.category === null ? 'Other' : body.category;
  if (typeof category !== 'string' || !CATEGORIES.includes(category)) {
    throw new HttpError(400, `Category must be one of: ${CATEGORIES.join(', ')}.`);
  }

  const spentOn = body.spentOn === undefined || body.spentOn === null ? todayIso() : body.spentOn;
  if (!isValidIsoDate(spentOn)) {
    throw new HttpError(400, 'spentOn must be a valid date in YYYY-MM-DD format.');
  }

  const notes = readOptionalText(body.notes, 'Notes', MAX_NOTES_LENGTH);

  const splitMode = body.splitMode === undefined || body.splitMode === null ? 'equal' : body.splitMode;
  if (splitMode !== 'equal' && splitMode !== 'exact') {
    throw new HttpError(400, "splitMode must be 'equal' or 'exact'.");
  }

  let splits;
  if (splitMode === 'equal') {
    if (!Array.isArray(body.participantIds) || body.participantIds.length === 0) {
      throw new HttpError(400, 'Pick at least one person to split this expense with.');
    }
    if (body.participantIds.some((id) => !Number.isInteger(id) || id <= 0)) {
      throw new HttpError(400, 'Each participant id must be a positive integer.');
    }
    const participantIds = [...new Set(body.participantIds)];
    const outsider = participantIds.find((id) => !memberIds.has(id));
    if (outsider !== undefined) {
      throw new HttpError(400, 'All participants must be members of this group.');
    }
    splits = computeEqualSplits(amountPaise, participantIds);
  } else {
    if (!Array.isArray(body.splits) || body.splits.length === 0) {
      throw new HttpError(400, 'Provide at least one split entry for an exact split.');
    }
    const seen = new Set();
    let total = 0;
    splits = body.splits.map((entry) => {
      if (!isPlainObject(entry)) {
        throw new HttpError(400, 'Each split must be an object with userId and amountPaise.');
      }
      const userId = readPositiveId(entry.userId, 'Each split needs a valid userId.');
      if (!memberIds.has(userId)) {
        throw new HttpError(400, 'All participants must be members of this group.');
      }
      if (seen.has(userId)) {
        throw new HttpError(400, 'Each member can appear only once in an exact split.');
      }
      seen.add(userId);
      if (!Number.isInteger(entry.amountPaise) || entry.amountPaise < 0) {
        throw new HttpError(400, 'Each split amount must be a whole number of paise (zero or more).');
      }
      total += entry.amountPaise;
      return { userId, sharePaise: entry.amountPaise };
    });

    if (total !== amountPaise) {
      throw new HttpError(
        400,
        `Split amounts must add up to the total (${formatPaise(amountPaise)}), but they add up to ${formatPaise(total)}.`,
      );
    }
    splits = splits.filter((split) => split.sharePaise > 0);
  }

  const insertExpense = db.prepare(
    `INSERT INTO expenses (group_id, title, amount_paise, paid_by, category, spent_on, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSplit = db.prepare(
    'INSERT INTO expense_splits (expense_id, user_id, share_paise) VALUES (?, ?, ?)',
  );

  const save = db.transaction(() => {
    const info = insertExpense.run(groupId, title, amountPaise, paidBy, category, spentOn, notes);
    const expenseId = Number(info.lastInsertRowid);
    for (const split of splits) {
      insertSplit.run(expenseId, split.userId, split.sharePaise);
    }
    return expenseId;
  });

  return getExpenseById(db, save());
}
