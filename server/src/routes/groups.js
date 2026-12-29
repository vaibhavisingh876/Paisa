import { Router } from 'express';
import { HttpError } from '../lib/httpError.js';
import {
  createExpense,
  createGroup,
  getGroupDetail,
  listGroups,
} from '../services/groups.js';

function parseGroupId(value) {
  if (!/^\d+$/.test(String(value))) throw new HttpError(404, 'Group not found.');
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new HttpError(404, 'Group not found.');
  return id;
}

export function createGroupsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ groups: listGroups(db) });
  });

  router.post('/', (req, res) => {
    const group = createGroup(db, req.body);
    res.status(201).json(group);
  });

  router.get('/:groupId', (req, res) => {
    const group = getGroupDetail(db, parseGroupId(req.params.groupId));
    if (!group) throw new HttpError(404, 'Group not found.');
    res.json(group);
  });

  router.post('/:groupId/expenses', (req, res) => {
    const groupId = parseGroupId(req.params.groupId);
    const expense = createExpense(db, groupId, req.body);
    res.status(201).json(expense);
  });

  return router;
}
