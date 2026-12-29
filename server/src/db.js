import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { seedDatabase } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DB_FILE = path.join(__dirname, '..', 'data', 'splitease.db');
const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

/**
 * Open (and if needed create) the SQLite database.
 *
 * @param {object} [options]
 * @param {string} [options.file] - path to the DB file, or ':memory:' for tests
 * @param {boolean} [options.seed=true] - load demo data when the DB is empty
 */
export function openDb({ file = DEFAULT_DB_FILE, seed = true } = {}) {
  const dbFile = file === ':memory:' ? file : path.resolve(file);

  if (dbFile !== ':memory:') {
    fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  }

  const db = new Database(dbFile);
  if (dbFile !== ':memory:') db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));

  if (seed) {
    const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
    if (count === 0) seedDatabase(db);
  }

  return db;
}
