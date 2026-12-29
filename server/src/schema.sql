-- Paisa database schema (SQLite)
-- Money is stored as integer paise (1 rupee = 100 paise) to avoid
-- floating-point rounding bugs. Paisa is a single-person tracker: there are no
-- accounts or sessions, just this person's transactions and a few settings.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS transactions (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  type         TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  title        TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  category     TEXT NOT NULL,
  occurred_on  TEXT NOT NULL DEFAULT (date('now')),
  notes        TEXT NOT NULL DEFAULT '',
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Small key/value store for preferences such as the monthly budget
-- (key = 'monthly_budget_paise', value = integer paise as text).
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_occurred_on
  ON transactions(occurred_on DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type
  ON transactions(type);
