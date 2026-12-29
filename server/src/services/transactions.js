import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  MAX_AMOUNT_PAISE,
  MAX_NOTES_LENGTH,
  MAX_SEARCH_LENGTH,
  MAX_TITLE_LENGTH,
} from '../lib/constants.js';
import { HttpError } from '../lib/httpError.js';
import { isValidMonthKey } from '../lib/months.js';
import {
  isPlainObject,
  isValidIsoDate,
  readOptionalText,
  readRequiredText,
  todayIso,
} from '../lib/validation.js';

export const CATEGORY_LISTS = {
  expense: EXPENSE_CATEGORIES,
  income: INCOME_CATEGORIES,
};

export const TRANSACTION_TYPES = ['income', 'expense'];

const SELECT_COLUMNS = `
  id,
  type,
  title,
  amount_paise AS amountPaise,
  category,
  occurred_on AS occurredOn,
  notes,
  created_at AS createdAt
`;

function mapRow(row) {
  return { ...row };
}

export function getTransactionById(db, id) {
  const row = db.prepare(`SELECT ${SELECT_COLUMNS} FROM transactions WHERE id = ?`).get(id);
  return row ? mapRow(row) : null;
}

function readType(value) {
  if (!TRANSACTION_TYPES.includes(value)) {
    throw new HttpError(400, 'Type must be either "income" or "expense".');
  }
  return value;
}

function readAmount(value) {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new HttpError(400, 'Amount must be a whole number of paise.');
  }
  if (value <= 0) {
    throw new HttpError(400, 'Amount must be greater than zero.');
  }
  if (value > MAX_AMOUNT_PAISE) {
    throw new HttpError(400, 'Amount cannot exceed ₹1,00,00,000.');
  }
  return value;
}

function readCategory(value, type) {
  const allowed = CATEGORY_LISTS[type];
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new HttpError(400, `Category must be a valid ${type} category.`);
  }
  return value;
}

/**
 * Validate a create (existing = null) or a partial update (existing = row).
 * Omitted fields keep their existing values on update.
 */
function buildInput(body, existing = null) {
  if (!isPlainObject(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }
  const has = (key) => body[key] !== undefined;

  const type = has('type') || !existing ? readType(body.type) : existing.type;

  const title =
    has('title') || !existing
      ? readRequiredText(body.title, 'Title', { maxLength: MAX_TITLE_LENGTH })
      : existing.title;

  const amountPaise =
    has('amountPaise') || !existing ? readAmount(body.amountPaise) : existing.amountPaise;

  let category;
  if (has('category')) {
    category = readCategory(body.category, type);
  } else if (existing && existing.type === type) {
    category = existing.category;
  } else {
    // Creating, or changing the type without choosing a compatible category.
    category = readCategory(undefined, type);
  }

  let occurredOn;
  if (has('occurredOn')) {
    if (!isValidIsoDate(body.occurredOn)) {
      throw new HttpError(400, 'Date must be a valid date in YYYY-MM-DD format.');
    }
    occurredOn = body.occurredOn;
  } else {
    occurredOn = existing ? existing.occurredOn : todayIso();
  }

  const notes = has('notes')
    ? readOptionalText(body.notes, 'Notes', MAX_NOTES_LENGTH)
    : existing?.notes ?? '';

  return { type, title, amountPaise, category, occurredOn, notes };
}

export function createTransaction(db, body) {
  const input = buildInput(body);
  const info = db
    .prepare(
      `INSERT INTO transactions (type, title, amount_paise, category, occurred_on, notes)
       VALUES (@type, @title, @amountPaise, @category, @occurredOn, @notes)`,
    )
    .run(input);
  return getTransactionById(db, Number(info.lastInsertRowid));
}

export function updateTransaction(db, id, body) {
  const existing = getTransactionById(db, id);
  if (!existing) throw new HttpError(404, 'Transaction not found.');

  const input = buildInput(body, existing);
  db.prepare(
    `UPDATE transactions
     SET type = @type,
         title = @title,
         amount_paise = @amountPaise,
         category = @category,
         occurred_on = @occurredOn,
         notes = @notes
     WHERE id = @id`,
  ).run({ ...input, id });

  return getTransactionById(db, id);
}

export function deleteTransaction(db, id) {
  const info = db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
  if (info.changes === 0) throw new HttpError(404, 'Transaction not found.');
}

/** Escape SQLite LIKE wildcards so a search for "100%" is matched literally. */
function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

/**
 * List transactions newest first. Supported filters: month (YYYY-MM), type,
 * category and free-text search (q) across title, notes and category.
 */
export function listTransactions(db, query = {}) {
  const where = [];
  const params = [];

  if (query.month !== undefined && query.month !== '') {
    if (!isValidMonthKey(query.month)) {
      throw new HttpError(400, 'Month must be in YYYY-MM format.');
    }
    where.push("substr(occurred_on, 1, 7) = ?");
    params.push(query.month);
  }

  if (query.type !== undefined && query.type !== '') {
    if (!TRANSACTION_TYPES.includes(query.type)) {
      throw new HttpError(400, 'Type filter must be "income" or "expense".');
    }
    where.push('type = ?');
    params.push(query.type);
  }

  if (query.category !== undefined && query.category !== '') {
    if (typeof query.category !== 'string' || query.category.length > 60) {
      throw new HttpError(400, 'Category filter is not valid.');
    }
    where.push('category = ?');
    params.push(query.category);
  }

  if (query.q !== undefined && query.q !== '') {
    if (typeof query.q !== 'string') {
      throw new HttpError(400, 'Search text must be text.');
    }
    const search = query.q.trim();
    if (search.length > MAX_SEARCH_LENGTH) {
      throw new HttpError(400, `Search text must be ${MAX_SEARCH_LENGTH} characters or fewer.`);
    }
    if (search) {
      const like = `%${escapeLike(search)}%`;
      where.push("(title LIKE ? ESCAPE '\\' OR notes LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\')");
      params.push(like, like, like);
    }
  }

  const sql = `SELECT ${SELECT_COLUMNS}
    FROM transactions
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY occurred_on DESC, id DESC`;

  return db.prepare(sql).all(...params).map(mapRow);
}
