import { Router } from 'express';
import { getBudgetPaise, setBudgetPaise } from '../services/budget.js';
import { getMonthlySummary } from '../services/summary.js';

export function createBudgetRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ monthlyBudgetPaise: getBudgetPaise(db) });
  });

  router.put('/', (req, res) => {
    const monthlyBudgetPaise = setBudgetPaise(db, req.body);
    res.json({ monthlyBudgetPaise });
  });

  return router;
}

export function createSummaryRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(getMonthlySummary(db, req.query.month));
  });

  return router;
}
