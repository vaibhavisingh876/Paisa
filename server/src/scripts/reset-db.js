import fs from 'node:fs';
import { config } from '../config.js';

// Wipes the entire SQLite database, including all transactions and the budget.
// Stop the dev server before running this, otherwise the file may be locked.
const files = ['', '-wal', '-shm', '-journal'].map((suffix) => `${config.dbFile}${suffix}`);

try {
  for (const file of files) fs.rmSync(file, { force: true });
  console.log(`Database deleted: ${config.dbFile}`);
  console.log('The next server start will create a fresh, empty database.');
} catch (error) {
  console.error(`Could not delete the database (${error.message}).`);
  console.error('Stop the running server first, then try `npm run db:reset` again.');
  process.exit(1);
}
