import { Hono } from 'hono';
import type { Env, Variables, Person } from '../types';
import { setMockUserCookie } from '../middleware/auth';

const auth = new Hono<{ Bindings: Env; Variables: Variables }>();

// Get current user
auth.get('/me', async (c) => {
  const user = c.get('currentUser');
  return c.json({ user });
});

// List all users (for mock switcher)
auth.get('/users', async (c) => {
  const result = await c.env.DB.prepare(
    `SELECT p.id, p.name, p.email, p.role_level, p.team_id, t.name as team_name
     FROM people p
     JOIN teams t ON p.team_id = t.id
     ORDER BY
       CASE p.role_level
         WHEN 'Exec' THEN 1
         WHEN 'VP' THEN 2
         WHEN 'Director' THEN 3
         WHEN 'Manager' THEN 4
         WHEN 'IC' THEN 5
       END,
       p.name`
  ).all();

  return c.json({ users: result.results });
});

// Switch user (mock auth)
auth.post('/switch/:userId', async (c) => {
  const { userId } = c.req.param();

  const user = await c.env.DB.prepare('SELECT * FROM people WHERE id = ?')
    .bind(userId)
    .first<Person>();

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  setMockUserCookie(c, userId);

  return c.json({ user });
});

export { auth as authRoutes };
