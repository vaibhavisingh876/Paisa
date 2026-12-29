import { HttpError } from '../lib/httpError.js';
import { currentMonthKey, isValidMonthKey, shiftMonth } from '../lib/months.js';
import { getBudgetPaise } from './budget.js';

export const TREND_MONTHS = 6;

/**
 * Totals for one calendar month plus a six-month income/expense trend ending
 * with that month. All amounts are integer paise.
 */
export function getMonthlySummary(db, monthInput) {
  let month;
  if (monthInput === undefined || monthInput === null || monthInput === '') {
    month = currentMonthKey();
  } else if (isValidMonthKey(monthInput)) {
    month = monthInput;
  } else {
    throw new HttpError(400, 'Month must be in YYYY-MM format.');
  }

  const totals = db
    .prepare(
      `SELECT type, SUM(amount_paise) AS totalPaise
       FROM transactions
       WHERE substr(occurred_on, 1, 7) = ?
       GROUP BY type`,
    )
    .all(month);

  let incomePaise = 0;
  let expensePaise = 0;
  for (const row of totals) {
    if (row.type === 'income') incomePaise = row.totalPaise;
    if (row.type === 'expense') expensePaise = row.totalPaise;
  }

  const categoryBreakdown = db
    .prepare(
      `SELECT category, SUM(amount_paise) AS totalPaise, COUNT(*) AS count
       FROM transactions
       WHERE substr(occurred_on, 1, 7) = ? AND type = 'expense'
       GROUP BY category
       ORDER BY totalPaise DESC, category ASC`,
    )
    .all(month);

  const firstTrendMonth = shiftMonth(month, -(TREND_MONTHS - 1));
  const trendRows = db
    .prepare(
      `SELECT substr(occurred_on, 1, 7) AS month, type, SUM(amount_paise) AS totalPaise
       FROM transactions
       WHERE substr(occurred_on, 1, 7) BETWEEN ? AND ?
       GROUP BY month, type`,
    )
    .all(firstTrendMonth, month);

  const byMonth = new Map();
  for (const row of trendRows) {
    const entry = byMonth.get(row.month) ?? { incomePaise: 0, expensePaise: 0 };
    if (row.type === 'income') entry.incomePaise = row.totalPaise;
    if (row.type === 'expense') entry.expensePaise = row.totalPaise;
    byMonth.set(row.month, entry);
  }

  const trend = [];
  for (let i = 0; i < TREND_MONTHS; i += 1) {
    const key = shiftMonth(firstTrendMonth, i);
    const entry = byMonth.get(key) ?? { incomePaise: 0, expensePaise: 0 };
    trend.push({ month: key, ...entry });
  }

  return {
    month,
    incomePaise,
    expensePaise,
    netPaise: incomePaise - expensePaise,
    budgetPaise: getBudgetPaise(db),
    categoryBreakdown,
    trend,
  };
}
