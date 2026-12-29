import { config } from '../config.js';
import { openDb } from '../db.js';
import { seedDatabase } from '../seed.js';

// `npm run seed` (from the repo root or server/) resets the SQLite database
// back to the demo data.
const db = openDb({ file: config.dbFile, seed: false });
const summary = seedDatabase(db, { reset: true });
db.close();

console.log(`Database reset and seeded at ${config.dbFile}`);
console.log(`  ${summary.users} users, ${summary.groups} groups, ${summary.expenses} expenses`);
