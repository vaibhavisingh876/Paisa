import { config } from './config.js';
import { openDb } from './db.js';
import { createApp } from './app.js';

const db = openDb({ file: config.dbFile });
const app = createApp(db, { clientOrigin: config.clientOrigin });

const server = app.listen(config.port, () => {
  console.log(`SplitEase API ready on http://localhost:${config.port}`);
  console.log(`Health check:    http://localhost:${config.port}/api/health`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
