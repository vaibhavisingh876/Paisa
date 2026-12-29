import { MAX_AMOUNT_PAISE } from '../lib/constants.js';
import { HttpError } from '../lib/httpError.js';
import { isPlainObject } from '../lib/validation.js';

const BUDGET_KEY = 'monthly_budget_paise';

/** The saved monthly budget in paise, or null when no budget is set. */
export function getBudgetPaise(db) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(BUDGET_KEY);
  if (!row) return null;
  const value = Number(row.value);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/**
 * Set or clear the monthly budget. Send { monthlyBudgetPaise: 2500000 } to set
 * it or { monthlyBudgetPaise: null } to clear it. Returns the new value.
 */
export function setBudgetPaise(db, body) {
  if (!isPlainObject(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }
  const value = body.monthlyBudgetPaise;
  if (value === null) {
    db.prepare('DELETE FROM settings WHERE key = ?').run(BUDGET_KEY);
    return null;
  }
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value <= 0 ||
    value > MAX_AMOUNT_PAISE
  ) {
    throw new HttpError(
      400,
      'Monthly budget must be a positive whole number of paise (or null to clear it).',
    );
  }
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(BUDGET_KEY, String(value));
  return value;
}
