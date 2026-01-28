import { Hono } from 'hono';
import type { Env, Variables } from '../types';

const teams = new Hono<{ Bindings: Env; Variables: Variables }>();

// List all teams
teams.get('/', async (c) => {
  const result = await c.env.DB.prepare(
    `SELECT t.*, pt.name as parent_team_name
     FROM teams t
     LEFT JOIN teams pt ON t.parent_team_id = pt.id
     ORDER BY t.name`
  ).all();

  return c.json({ teams: result.results });
});

// Get team by ID
teams.get('/:id', async (c) => {
  const { id } = c.req.param();

  const team = await c.env.DB.prepare(
    `SELECT t.*, pt.name as parent_team_name
     FROM teams t
     LEFT JOIN teams pt ON t.parent_team_id = pt.id
     WHERE t.id = ?`
  )
    .bind(id)
    .first();

  if (!team) {
    return c.json({ error: 'Team not found' }, 404);
  }

  return c.json({ team });
});

// Get team members
teams.get('/:id/members', async (c) => {
  const { id } = c.req.param();

  const result = await c.env.DB.prepare(
    `SELECT p.*
     FROM people p
     WHERE p.team_id = ?
     ORDER BY
       CASE p.role_level
         WHEN 'Exec' THEN 1
         WHEN 'VP' THEN 2
         WHEN 'Director' THEN 3
         WHEN 'Manager' THEN 4
         WHEN 'IC' THEN 5
       END,
       p.name`
  )
    .bind(id)
    .all();

  return c.json({ members: result.results });
});

export { teams as teamsRoutes };
