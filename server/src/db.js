import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DB_FILE = path.join(__dirname, '..', 'data', 'paisa.db');
const SCHEMA_FILE = path.join(__dirname, 'schema.sql');

/**
 * Open (and if needed create) the SQLite database and make sure the schema
 * exists. The database starts completely empty — there is no sample data.
 *
 * @param {object} [options]
 * @param {string} [options.file] - path to the DB file, or ':memory:' for tests
 */
export function openDb({ file = DEFAULT_DB_FILE } = {}) {
  const dbFile = file === ':memory:' ? file : path.resolve(file);

  if (dbFile !== ':memory:') {
    fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  }

  const db = new Database(dbFile);
  if (dbFile !== ':memory:') db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));

  return db;
}
