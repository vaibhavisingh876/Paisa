import path from 'node:path';
import { fileURLToPath } from 'node:url';

// server/src/config.js -> server/
export const SERVER_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Load variables from server/.env when the file exists (Node >= 20.12 / 22).
try {
  process.loadEnvFile(path.join(SERVER_ROOT, '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  dbFile: process.env.DB_FILE
    ? path.resolve(SERVER_ROOT, process.env.DB_FILE)
    : path.join(SERVER_ROOT, 'data', 'splitease.db'),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};
