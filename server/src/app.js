import express from 'express';
import cors from 'cors';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  MAX_AMOUNT_PAISE,
} from './lib/constants.js';
import { HttpError } from './lib/httpError.js';
import { createBudgetRouter, createSummaryRouter } from './routes/budget.js';
import { createTransactionsRouter } from './routes/transactions.js';

/**
 * Build the Express app around an open database connection.
 * Keeping this separate from index.js makes the API easy to test with an
 * in-memory SQLite database.
 */
export function createApp(db, { clientOrigin = 'http://localhost:5173' } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'paisa-api', time: new Date().toISOString() });
  });

  app.get('/api/meta', (req, res) => {
    res.json({
      currency: 'INR',
      expenseCategories: EXPENSE_CATEGORIES,
      incomeCategories: INCOME_CATEGORIES,
      maxAmountPaise: MAX_AMOUNT_PAISE,
    });
  });

  app.use('/api/transactions', createTransactionsRouter(db));
  app.use('/api/summary', createSummaryRouter(db));
  app.use('/api/budget', createBudgetRouter(db));

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Central error handler. Express recognises it by its four parameters.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err instanceof HttpError) {
      return res.status(err.status).json({
        error: err.message,
        ...(err.details ? { details: err.details } : {}),
      });
    }

    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request body is too large.' });
    }

    console.error(err);
    return res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  });

  return app;
}
