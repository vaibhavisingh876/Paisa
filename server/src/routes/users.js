import { Router } from 'express';

export function createUsersRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const users = db
      .prepare(
        `SELECT id, name, email, avatar_color AS avatarColor
         FROM users
         ORDER BY name COLLATE NOCASE`,
      )
      .all();
    res.json({ users });
  });

  return router;
}
