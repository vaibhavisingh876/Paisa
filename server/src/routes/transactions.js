import { Router } from 'express';
import { HttpError } from '../lib/httpError.js';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from '../services/transactions.js';

function parseTransactionId(value) {
  if (!/^\d+$/.test(String(value))) throw new HttpError(404, 'Transaction not found.');
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new HttpError(404, 'Transaction not found.');
  }
  return id;
}

export function createTransactionsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const transactions = listTransactions(db, req.query);
    res.json({ transactions, total: transactions.length });
  });

  router.post('/', (req, res) => {
    const transaction = createTransaction(db, req.body);
    res.status(201).json(transaction);
  });

  router.patch('/:transactionId', (req, res) => {
    const transaction = updateTransaction(db, parseTransactionId(req.params.transactionId), req.body);
    res.json(transaction);
  });

  router.delete('/:transactionId', (req, res) => {
    deleteTransaction(db, parseTransactionId(req.params.transactionId));
    res.status(204).end();
  });

  return router;
}
